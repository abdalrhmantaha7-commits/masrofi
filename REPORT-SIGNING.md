# Masrofi Signing Report

- Date: 2026-12-22
- Tool: plumesign 2.7.3 CLI (official binary, SHA-256 94664749fbbceb9a16bf89583f473dafb9b35c8d058a9d8665dc963b3453c6fc)
- Input: D:\Projects\masrofi\masrofi-unsigned.ipa (9,359,179 bytes, SHA-256 8008E0EBBD205ACD3E662A7CCE226CD4CB085E3DF0A13506001CDAE19CE04EF0)
- Output: D:\Projects\masrofi\masrofi-signed.ipa (9,833,413 bytes, SHA-256 66E2783ABBEBA6D11BD2492C00963877849388CD6AB8C3D29664A64BC3DAB8A4)
- Account/team: abdalrhmantaha7@gmail.com, team 4CU35L2FPZ
- Bundle ID: com.abdalrhmantaha.masrofi.4CU35L2FPZ (version 1.0.0, build 1; plumesign appends the team ID for Apple ID signing without --custom-identifier)
- Signing certificate: iPhone Developer: abdalrhmantaha7@gmail.com (K8ZTTQW72X)
- Provisioning profile: iOS Team Provisioning Profile, created 2026-12-22, expires 2026-12-29 (7-day free-account limit)
- Device: Abdalrahman iPhone 17 (UDID 00008150-0011519434F3401C), registered and installed
- Installation result: plumesign reported 100% progress and "Installation complete!"
- Workaround: anisette traffic was routed through a local proxy to ani.sidestore.zip with a current-Mac identity because the default server returned Apple error -29004.
- Security: password and 2FA code were entered via a hidden-input wrapper and not logged; changing the Apple ID password is recommended because the earlier plumesign prompt displayed it on screen.
