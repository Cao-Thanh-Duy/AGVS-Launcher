#[cfg(windows)]
mod platform {
    use std::{io, ptr, slice};
    use windows_sys::Win32::{
        Foundation::ERROR_NOT_FOUND,
        Security::Credentials::{
            CredDeleteW, CredFree, CredReadW, CredWriteW, CREDENTIALW,
            CRED_MAX_CREDENTIAL_BLOB_SIZE, CRED_PERSIST_LOCAL_MACHINE, CRED_TYPE_GENERIC,
        },
    };

    fn wide(value: &str) -> Vec<u16> {
        value.encode_utf16().chain([0]).collect()
    }

    fn missing(error: &io::Error) -> bool {
        error.raw_os_error() == Some(ERROR_NOT_FOUND as i32)
    }

    pub fn read(target: &str) -> io::Result<Option<String>> {
        let mut entry = ptr::null_mut();
        let target = wide(target);
        if unsafe { CredReadW(target.as_ptr(), CRED_TYPE_GENERIC, 0, &mut entry) } == 0 {
            let error = io::Error::last_os_error();
            return if missing(&error) {
                Ok(None)
            } else {
                Err(error)
            };
        }

        // CredReadW cấp phát một khối chứa cả CREDENTIALW và blob.
        let token = unsafe {
            let credential = &*entry;
            let len = credential.CredentialBlobSize as usize;
            let value = if len == 0 {
                Ok(None)
            } else {
                let blob = slice::from_raw_parts(credential.CredentialBlob, len);
                std::str::from_utf8(blob)
                    .map(|token| Some(token.to_owned()))
                    .map_err(|_| io::Error::from(io::ErrorKind::InvalidData))
            };
            CredFree(entry.cast());
            value
        };
        token
    }

    pub fn write(target: &str, token: &str) -> io::Result<()> {
        if token.is_empty() || token.len() > CRED_MAX_CREDENTIAL_BLOB_SIZE as usize {
            return Err(io::Error::from(io::ErrorKind::InvalidInput));
        }
        let mut target = wide(target);
        let mut user_name = wide("AGVS Launcher");
        let mut blob = token.as_bytes().to_vec();
        let entry = CREDENTIALW {
            Type: CRED_TYPE_GENERIC,
            TargetName: target.as_mut_ptr(),
            CredentialBlobSize: blob.len() as u32,
            CredentialBlob: blob.as_mut_ptr(),
            Persist: CRED_PERSIST_LOCAL_MACHINE,
            UserName: user_name.as_mut_ptr(),
            ..CREDENTIALW::default()
        };
        let written = unsafe { CredWriteW(&entry, 0) };
        if written == 0 {
            return Err(io::Error::last_os_error());
        }
        Ok(())
    }

    pub fn delete(target: &str) -> io::Result<()> {
        let target = wide(target);
        if unsafe { CredDeleteW(target.as_ptr(), CRED_TYPE_GENERIC, 0) } == 0 {
            let error = io::Error::last_os_error();
            if !missing(&error) {
                return Err(error);
            }
        }
        Ok(())
    }
}

#[cfg(not(windows))]
mod platform {
    use std::io;

    pub fn read(_target: &str) -> io::Result<Option<String>> {
        Ok(None)
    }

    pub fn write(_target: &str, _token: &str) -> io::Result<()> {
        Err(io::Error::from(io::ErrorKind::Unsupported))
    }

    pub fn delete(_target: &str) -> io::Result<()> {
        Ok(())
    }
}

pub use platform::{delete, read, write};
