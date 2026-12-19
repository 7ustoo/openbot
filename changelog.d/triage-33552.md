### Fixed

- Some proxies blocked sign-in on self-hosted servers. If your proxy rejects Encrypted Client Hello, you can now set `OPENBOT_ACCOUNT_PROXY_COMPATIBILITY=1` on the server and restart it. Certificate checks stay on.
