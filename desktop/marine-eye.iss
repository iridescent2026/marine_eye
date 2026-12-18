; 智海渔图 · Marine Eye —— Windows 安装包脚本（Inno Setup 6）
; 构建：ISCC.exe /DAppVersion=1.0.0 desktop\marine-eye.iss
; 产物：dist\installer\MarineEye-Setup.exe（Release 资产名固定，latest 下载链接永远指向最新版）

#ifndef AppVersion
  #define AppVersion "0.0.0"
#endif
#define AppName "智海渔图"
#define AppNameEn "MarineEye"
#define AppExe "MarineEye.exe"
#define AppUrl "https://github.com/iridescent2026/marine_eye"

[Setup]
AppId={{B4E7A1C2-3F5D-4E8A-9C61-7D2F0A9B5E43}
AppName={#AppName} · Marine Eye
AppVersion={#AppVersion}
AppVerName={#AppName} {#AppVersion}
AppPublisher={#AppName}
AppPublisherURL={#AppUrl}
AppSupportURL={#AppUrl}
DefaultDirName={autopf}\{#AppNameEn}
DefaultGroupName={#AppName}
DisableProgramGroupPage=yes
; 按当前用户安装（%LOCALAPPDATA%\Programs\MarineEye），不弹管理员权限框
PrivilegesRequired=lowest
OutputDir=..\dist\installer
OutputBaseFilename=MarineEye-Setup
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName={#AppName} · Marine Eye
Compression=lzma2/normal
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
VersionInfoVersion={#AppVersion}
VersionInfoProductName={#AppName} · Marine Eye
VersionInfoDescription=智海渔图 Windows 安装包

[Languages]
Name: "chs"; MessagesFile: "languages\ChineseSimplified.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: checkedonce

[Files]
Source: "..\dist\{#AppNameEn}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#AppName}"; Filename: "{app}\{#AppExe}"; WorkingDir: "{app}"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,{#AppName}}"; Flags: nowait postinstall skipifsilent
