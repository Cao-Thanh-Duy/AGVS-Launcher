use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use reqwest::{Client, RequestBuilder, Response, StatusCode, Url};
use serde::{de::DeserializeOwned, Deserialize, Serialize};
use tauri::State;
use tokio::sync::Mutex;

use super::{credentials, simulator};

const REQUEST_TIMEOUT: Duration = Duration::from_secs(5);
const SESSION_DURATION: Duration = Duration::from_secs(8 * 60 * 60);
const AUTH_REQUIRED: &str = "AUTH_REQUIRED";
const SESSION_REPLACED: &str = "AUTH_SESSION_REPLACED";
const CREDENTIAL_ERROR: &str = "AUTH_CREDENTIAL_ERROR";
const CLOSE_FAILED: &str = "SIMULATOR_CLOSE_FAILED";

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UserProfile {
    id: String,
    username: String,
    full_name: String,
    email: Option<String>,
    role: LauncherRole,
    must_change_password: bool,
}

#[derive(Clone, Deserialize, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
enum LauncherRole {
    Trainee,
    Instructor,
    TrainingManager,
}

#[derive(Clone, Serialize)]
pub struct Session {
    user: UserProfile,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TokenResponse {
    access_token: String,
    refresh_token: String,
    expires_in: u64,
    user: UserProfile,
}

struct ActiveSession {
    tokens: TokenResponse,
    access_expires_at: Instant,
    session_expires_at: u64,
    remember_me: bool,
}

impl ActiveSession {
    fn view(&self) -> Session {
        Session {
            user: self.tokens.user.clone(),
        }
    }
}

#[derive(Deserialize, Serialize)]
struct SavedSession {
    refresh_token: String,
    expires_at: u64,
}

fn now_seconds() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

#[derive(Deserialize, Serialize)]
pub struct ErrorDetail {
    field: String,
    message: String,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthError {
    code: String,
    message: String,
    #[serde(default)]
    details: Vec<ErrorDetail>,
    #[serde(skip_deserializing)]
    status: Option<u16>,
    #[serde(skip_deserializing)]
    session_ended: bool,
    #[serde(skip_deserializing)]
    client_close_failed: bool,
}

impl AuthError {
    pub(crate) fn new(code: &str, message: &str) -> Self {
        Self {
            code: code.to_owned(),
            message: message.to_owned(),
            details: Vec::new(),
            status: None,
            session_ended: false,
            client_close_failed: false,
        }
    }

    fn required() -> Self {
        Self::new(AUTH_REQUIRED, "Bạn cần đăng nhập lại.")
    }

    fn credential() -> Self {
        Self::new(
            CREDENTIAL_ERROR,
            "Không truy cập được Windows Credential Manager.",
        )
    }

    fn invalid_response() -> Self {
        Self::new(
            "AUTH_RESPONSE_INVALID",
            "Máy chủ trả dữ liệu đăng nhập không hợp lệ.",
        )
    }

    fn expired() -> Self {
        Self::new("AUTH_REFRESH_INVALID", "Phiên đăng nhập đã hết hạn.")
    }

    fn replaced(&self) -> bool {
        self.status == Some(401) && self.code == SESSION_REPLACED
    }
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoginRequest {
    username: String,
    password: String,
    remember_me: bool,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PasswordChange {
    current_password: String,
    new_password: String,
}

pub struct AuthState {
    http: Client,
    base: Url,
    credential_target: String,
    // Giữ khóa trong suốt lần gọi API để refresh, đổi mật khẩu và đăng xuất không dùng lại token cũ.
    active: Mutex<Option<ActiveSession>>,
}

impl AuthState {
    pub fn new(api_url: &str) -> Option<Self> {
        let base = Url::parse(&format!("{}/", api_url.trim_end_matches('/'))).ok()?;
        let dev_loopback = cfg!(debug_assertions)
            && base.scheme() == "http"
            && matches!(base.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
        if !(base.scheme() == "https" || dev_loopback)
            || base.host_str().is_none()
            || !base.username().is_empty()
            || base.password().is_some()
            || base.query().is_some()
            || base.fragment().is_some()
        {
            return None;
        }
        let http = Client::builder()
            .timeout(REQUEST_TIMEOUT)
            .redirect(reqwest::redirect::Policy::none())
            .retry(reqwest::retry::never())
            .build()
            .ok()?;
        Some(Self {
            http,
            credential_target: format!("vn.edu.fpt.agvs.launcher:{}", base),
            base,
            active: Mutex::new(None),
        })
    }

    fn endpoint(&self, path: &str) -> Url {
        self.base
            .join(path)
            .expect("Đường dẫn API nội bộ không hợp lệ")
    }

    async fn send(request: RequestBuilder) -> Result<Response, AuthError> {
        let response = request.send().await.map_err(|error| {
            // Kết nối chưa mở thì Backend chưa nhận request. Timeout sau khi gửi có thể đã xoay token.
            let code = if error.is_connect() {
                "AUTH_OFFLINE"
            } else {
                "AUTH_UNAVAILABLE"
            };
            AuthError::new(code, "Không kết nối được máy chủ.")
        })?;
        let status = response.status();
        if status.is_success() {
            return Ok(response);
        }
        let mut error = response.json::<AuthError>().await.unwrap_or_else(|_| {
            if status == StatusCode::TOO_MANY_REQUESTS {
                AuthError::new("RATE_LIMITED", "Thử quá nhiều lần. Vui lòng thử lại sau.")
            } else {
                AuthError::new("AUTH_REQUEST_FAILED", "Máy chủ từ chối yêu cầu.")
            }
        });
        error.status = Some(status.as_u16());
        Err(error)
    }

    async fn json<T: DeserializeOwned>(response: Response) -> Result<T, AuthError> {
        response
            .json()
            .await
            .map_err(|_| AuthError::invalid_response())
    }

    async fn revoke(&self, refresh_token: &str) -> Result<(), AuthError> {
        Self::send(
            self.http
                .post(self.endpoint("auth/logout"))
                .json(&serde_json::json!({ "refreshToken": refresh_token })),
        )
        .await
        .map(|_| ())
    }

    fn delete_if_current(&self, refresh_token: &str) -> Result<(), AuthError> {
        let saved = self.remembered()?;
        if saved.is_some_and(|entry| entry.refresh_token == refresh_token) {
            credentials::delete(&self.credential_target).map_err(|_| AuthError::credential())?;
        }
        Ok(())
    }

    fn remembered(&self) -> Result<Option<SavedSession>, AuthError> {
        credentials::read(&self.credential_target)
            .map_err(|_| AuthError::credential())?
            .map(|entry| serde_json::from_str(&entry).map_err(|_| AuthError::credential()))
            .transpose()
    }

    async fn install(
        &self,
        active: &mut Option<ActiveSession>,
        tokens: TokenResponse,
        remember_me: bool,
        session_expires_at: u64,
    ) -> Result<Session, AuthError> {
        let access_expires_at = Instant::now()
            .checked_add(Duration::from_secs(tokens.expires_in))
            .filter(|_| {
                tokens.expires_in > 0
                    && !tokens.access_token.is_empty()
                    && !tokens.refresh_token.is_empty()
            })
            .ok_or_else(AuthError::invalid_response)?;
        let persisted = if remember_me {
            // Thời điểm kết thúc giữ nguyên khi xoay vòng hoặc mở lại Launcher (BR-02).
            let entry = serde_json::to_string(&SavedSession {
                refresh_token: tokens.refresh_token.clone(),
                expires_at: session_expires_at,
            })
            .map_err(|_| AuthError::credential())?;
            credentials::write(&self.credential_target, &entry)
        } else {
            credentials::delete(&self.credential_target)
        };
        if persisted.is_err() {
            // Token cũ đã mất hiệu lực sau rotation, không để lần mở sau thử dùng lại.
            let _ = credentials::delete(&self.credential_target);
            let _ = self.revoke(&tokens.refresh_token).await;
            *active = None;
            let mut error = AuthError::credential();
            error.session_ended = true;
            return Err(error);
        }
        let session = ActiveSession {
            tokens,
            access_expires_at,
            session_expires_at,
            remember_me,
        };
        let view = session.view();
        *active = Some(session);
        Ok(view)
    }

    async fn end_invalid_session(
        &self,
        active: &mut Option<ActiveSession>,
        refresh_token: &str,
        mut error: AuthError,
    ) -> AuthError {
        *active = None;
        error.session_ended = true;
        if self.delete_if_current(refresh_token).is_err() {
            error
                .message
                .push_str(" Không xóa được phiên đã ghi nhớ trong Windows.");
        }
        error.client_close_failed = match simulator::running_processes() {
            Ok(processes) => simulator::close(&processes).await.is_err(),
            Err(_) => true,
        };
        error
    }

    async fn rotate(
        &self,
        active: &mut Option<ActiveSession>,
        saved: SavedSession,
        remember_me: bool,
    ) -> Result<Session, AuthError> {
        let SavedSession {
            refresh_token,
            expires_at,
        } = saved;
        if expires_at <= now_seconds() {
            let error = self
                .end_invalid_session(active, &refresh_token, AuthError::expired())
                .await;
            let _ = self.revoke(&refresh_token).await;
            return Err(error);
        }
        let request = self
            .http
            .post(self.endpoint("auth/refresh"))
            .json(&serde_json::json!({ "refreshToken": refresh_token }));
        let result = match Self::send(request).await {
            Ok(response) => Self::json(response).await,
            Err(error) => Err(error),
        };
        match result {
            Ok(tokens) => {
                let result = self.install(active, tokens, remember_me, expires_at).await;
                if let Err(error) = result {
                    return Err(self
                        .end_invalid_session(active, &refresh_token, error)
                        .await);
                }
                result
            }
            Err(error) if error.code == "AUTH_OFFLINE" => Err(error),
            Err(error) => {
                // Không gửi lại refresh token khi kết quả lần xoay trước không xác định (BR-02/43).
                Err(self
                    .end_invalid_session(active, &refresh_token, error)
                    .await)
            }
        }
    }

    async fn refresh_current(
        &self,
        active: &mut Option<ActiveSession>,
    ) -> Result<Session, AuthError> {
        let current = active.as_ref().ok_or_else(AuthError::required)?;
        let saved = SavedSession {
            refresh_token: current.tokens.refresh_token.clone(),
            expires_at: current.session_expires_at,
        };
        self.rotate(active, saved, current.remember_me).await
    }

    async fn authorized(
        &self,
        active: &mut Option<ActiveSession>,
        request: impl Fn(&str) -> RequestBuilder,
    ) -> Result<Response, AuthError> {
        let current = active.as_ref().ok_or_else(AuthError::required)?;
        if current.access_expires_at <= Instant::now()
            || current.session_expires_at <= now_seconds()
        {
            self.refresh_current(active).await?;
        }
        let current = active.as_ref().ok_or_else(AuthError::required)?;
        let result = Self::send(request(&current.tokens.access_token)).await;
        let result = match result {
            Err(error) if error.status == Some(401) && error.code == AUTH_REQUIRED => {
                self.refresh_current(active).await?;
                let current = active.as_ref().ok_or_else(AuthError::required)?;
                Self::send(request(&current.tokens.access_token)).await
            }
            result => result,
        };
        match result {
            Err(error)
                if error.replaced()
                    || (error.status == Some(401) && error.code == AUTH_REQUIRED) =>
            {
                let token = active
                    .as_ref()
                    .ok_or_else(AuthError::required)?
                    .tokens
                    .refresh_token
                    .clone();
                Err(self.end_invalid_session(active, &token, error).await)
            }
            result => result,
        }
    }
}

#[tauri::command]
pub async fn auth_login(
    state: State<'_, AuthState>,
    request: LoginRequest,
) -> Result<Session, AuthError> {
    let mut active = state.active.lock().await;
    let session_expires_at = now_seconds() + SESSION_DURATION.as_secs();
    let response = AuthState::send(state.http.post(state.endpoint("auth/login")).json(
        &serde_json::json!({
            "client": "launcher",
            "username": request.username,
            "password": request.password,
            "rememberMe": request.remember_me,
        }),
    ))
    .await?;
    let tokens = AuthState::json(response).await?;
    state
        .install(&mut active, tokens, request.remember_me, session_expires_at)
        .await
}

#[tauri::command]
pub async fn auth_restore(state: State<'_, AuthState>) -> Result<Option<Session>, AuthError> {
    let mut active = state.active.lock().await;
    if let Some(current) = active.as_ref() {
        return Ok(Some(current.view()));
    }
    match state.remembered()? {
        Some(saved) => state.rotate(&mut active, saved, true).await.map(Some),
        None => Ok(None),
    }
}

#[tauri::command]
pub async fn auth_check(state: State<'_, AuthState>) -> Result<Option<Session>, AuthError> {
    let mut active = state.active.lock().await;
    if active.is_none() {
        return Ok(None);
    }
    let response = state
        .authorized(&mut active, |access| {
            state.http.get(state.endpoint("me")).bearer_auth(access)
        })
        .await?;
    let profile = AuthState::json(response).await?;
    let current = active.as_mut().ok_or_else(AuthError::required)?;
    current.tokens.user = profile;
    Ok(Some(current.view()))
}

#[tauri::command]
pub async fn auth_change_password(
    state: State<'_, AuthState>,
    request: PasswordChange,
) -> Result<Session, AuthError> {
    let mut active = state.active.lock().await;
    let response = state
        .authorized(&mut active, |access| {
            state
                .http
                .put(state.endpoint("me/password"))
                .bearer_auth(access)
                .json(&request)
        })
        .await?;
    let tokens = AuthState::json(response).await?;
    let current = active.as_ref().ok_or_else(AuthError::required)?;
    let (remember_me, expires_at) = (current.remember_me, current.session_expires_at);
    state
        .install(&mut active, tokens, remember_me, expires_at)
        .await
}

#[tauri::command]
pub async fn auth_logout(state: State<'_, AuthState>, confirmed: bool) -> Result<(), AuthError> {
    let mut active = state.active.lock().await;
    let Some(current) = active.as_ref() else {
        return Ok(());
    };
    let processes = simulator::running_processes()
        .map_err(|_| AuthError::new(CLOSE_FAILED, "Không kiểm tra được trạng thái mô phỏng."))?;
    if !processes.is_empty() && !confirmed {
        return Err(AuthError::new("SIMULATOR_RUNNING", "Mô phỏng đang chạy."));
    }
    // Unity cần token còn hiệu lực khi lưu và gửi ABORTED trước khi tiến trình kết thúc.
    simulator::close(&processes).await.map_err(|_| {
        AuthError::new(
            CLOSE_FAILED,
            "Chưa đóng được mô phỏng. Hãy đóng mô phỏng rồi thử lại.",
        )
    })?;
    let revoked = state.revoke(&current.tokens.refresh_token).await;
    let deleted = state.delete_if_current(&current.tokens.refresh_token);
    *active = None;
    match (revoked, deleted) {
        (Ok(()), Ok(())) => Ok(()),
        (revoked, deleted) => {
            let message = match (revoked.is_err(), deleted.is_err()) {
                (true, true) => "Không thu hồi được phiên trên máy chủ và không xóa được phiên đã ghi nhớ trong Windows.",
                (true, false) => "Đã đăng xuất trên máy này. Không thu hồi được phiên trên máy chủ.",
                (false, _) => "Phiên đã bị thu hồi. Không xóa được phiên đã ghi nhớ trong Windows.",
            };
            let mut error = AuthError::new("AUTH_LOGOUT_INCOMPLETE", message);
            error.session_ended = true;
            Err(error)
        }
    }
}

/// Dữ liệu Home mà Launcher được đọc. Chỉ cho phép đúng các đường dẫn này để WebView không dùng token gọi API khác.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ClientResource {
    Version,
    Exercises,
}

/// GET dữ liệu cho L-02 bằng access token đang giữ trong Rust (tự refresh như các command khác).
#[tauri::command]
pub async fn client_get(
    state: State<'_, AuthState>,
    resource: ClientResource,
) -> Result<serde_json::Value, AuthError> {
    let url = state.endpoint(match resource {
        ClientResource::Version => "client/version",
        ClientResource::Exercises => "client/exercises",
    });
    let mut active = state.active.lock().await;
    let response = state
        .authorized(&mut active, |token| {
            state.http.get(url.clone()).bearer_auth(token)
        })
        .await?;
    AuthState::json(response).await
}

/// Máy chủ có trả lời không (GET /health, không cần đăng nhập). Dùng URL của bản build giống các command khác.
#[tauri::command]
pub async fn server_health(state: State<'_, AuthState>) -> Result<bool, ()> {
    Ok(AuthState::send(state.http.get(state.endpoint("health")))
        .await
        .is_ok())
}

#[derive(Deserialize)]
struct LaunchTicketResponse {
    ticket: String,
}

impl AuthState {
    /// URL API truyền cho Unity qua `--api` (không có dấu / cuối).
    pub(crate) fn api_base(&self) -> String {
        self.base.as_str().trim_end_matches('/').to_owned()
    }

    /// POST /auth/launch-ticket — vé 60 giây, dùng một lần (SRS 3.8.2). Token không rời Rust.
    pub(crate) async fn launch_ticket(&self) -> Result<String, AuthError> {
        let url = self.endpoint("auth/launch-ticket");
        let mut active = self.active.lock().await;
        let response = self
            .authorized(&mut active, |token| {
                self.http.post(url.clone()).bearer_auth(token)
            })
            .await?;
        let body: LaunchTicketResponse = Self::json(response).await?;
        if body.ticket.is_empty() {
            return Err(AuthError::invalid_response());
        }
        Ok(body.ticket)
    }
}
