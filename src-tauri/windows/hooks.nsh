; Hook bộ cài NSIS của Tauri (bundle.windows.nsis.installerHooks) — LCH-06.
; Gỡ Launcher bằng Windows: hỏi có xóa luôn bản mô phỏng đã tải về không. Launcher tự xóa (agvs-launcher.exe --remove-client)
; vì chỉ Launcher biết thư mục cài người dùng đã chọn. Không hỏi khi Launcher tự cập nhật (/UPDATE) hay gỡ im lặng (/S).

!macro NSIS_HOOK_PREUNINSTALL
  ${If} $UpdateMode <> 1
  ${AndIfNot} ${Silent}
    MessageBox MB_YESNO|MB_ICONQUESTION "Xóa luôn bản mô phỏng AGVS đã tải về máy này?$\r$\n$\r$\nChọn Không để giữ lại: cài Launcher lại thì dùng tiếp được, không phải tải lại." /SD IDNO IDNO agvs_keep_client
    ExecWait '"$INSTDIR\${MAINBINARYNAME}.exe" --remove-client' $0
    ${If} $0 == 1
      MessageBox MB_OK|MB_ICONEXCLAMATION "Mô phỏng đang chạy nên chưa xóa được. Đóng mô phỏng rồi xóa thư mục cài bằng tay, hoặc gỡ lại."
    ${ElseIf} $0 != 0
      MessageBox MB_OK|MB_ICONEXCLAMATION "Chưa xóa được bản mô phỏng. Hãy xóa thư mục cài bằng tay."
    ${EndIf}
    agvs_keep_client:
  ${EndIf}
!macroend
