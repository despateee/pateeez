# Win32 Persistent OS Bridge cho PATEEEZ V2.0 (Chrome CDP + Foreground Sensor + Fullscreen Zen + Copy/Paste/Media + WS_POPUP Harden)
# Giao thức TAB-separated qua stdin -> trả đúng 1 dòng UTF-8 "OK ..." hoặc "ERR ...":
#   FIND <profileDir>               -> "OK <hwnd>"
#   SHOW <hwnd> <x> <y> <w> <h>     -> hiện cửa sổ, đưa lên trước
#   HIDE <hwnd>                     -> ẩn hoàn toàn
#   STATE <hwnd>                    -> "OK <visible:0|1> <L> <T> <W> <H>"
#   CLOSE <hwnd>                    -> gửi WM_CLOSE
#   FG_INFO <ignorePid>             -> "OK <json>" (hwnd, pid, proc, cls, title, fullscreen)
#   COPY_SEL                        -> nhả phím Alt/Win nếu đang giữ, bắn Ctrl+C vào cửa sổ hiện hành -> "OK <hwnd>"
#   PASTE_TO <hwnd>                 -> focus lại <hwnd> và bắn Ctrl+V -> "OK"
#   MEDIA_KEY <vk> <count>          -> bắn phím media/volume -> "OK"
#   HARDEN <hwnd1,hwnd2,...>        -> ép WS_POPUP + WS_EX_TOOLWINDOW + tắt viền bo Win11 -> "OK"
#   QUIT
$ErrorActionPreference = "Stop"
$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8

Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Runtime.InteropServices;

public class AgyChromeWin {
  public delegate bool EnumProc(IntPtr h, IntPtr l);

  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int L, T, R, B; }

  [StructLayout(LayoutKind.Sequential)]
  public struct MONITORINFO {
    public int cbSize;
    public RECT rcMonitor;
    public RECT rcWork;
    public uint dwFlags;
  }

  const int GWL_STYLE = -16;
  const int GWL_EXSTYLE = -20;
  const uint WS_CAPTION     = 0x00C00000;
  const uint WS_BORDER      = 0x00800000;
  const uint WS_DLGFRAME    = 0x00400000;
  const uint WS_THICKFRAME  = 0x00040000;
  const uint WS_SYSMENU     = 0x00080000;
  const uint WS_MINIMIZEBOX = 0x00020000;
  const uint WS_MAXIMIZEBOX = 0x00010000;
  const uint WS_POPUP       = 0x80000000;
  const uint WS_EX_TOOLWINDOW = 0x00000080;
  const uint WS_EX_APPWINDOW  = 0x00040000;

  const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
  const int DWMWCP_DONOTROUND = 1;
  const uint KEYEVENTF_KEYUP = 0x0002;

  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern bool SetWindowTextW(IntPtr h, string lpString);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassNameW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint dwFlags);
  [DllImport("user32.dll")] public static extern bool GetMonitorInfo(IntPtr hMonitor, ref MONITORINFO lpmi);
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr64(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr64(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int vKey);

  public static IntPtr FindTopWindow(uint pid) {
    IntPtr best = IntPtr.Zero; long bestArea = 0;
    EnumWindows(delegate (IntPtr h, IntPtr l) {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p != pid) return true;
      StringBuilder sb = new StringBuilder(64); GetClassNameW(h, sb, 64);
      if (sb.ToString() != "Chrome_WidgetWin_1") return true;
      RECT r; GetWindowRect(h, out r);
      int w = r.R - r.L, hh = r.B - r.T;
      long a = (long)w * hh;
      if (w >= 200 && hh >= 200 && a > bestArea) { best = h; bestArea = a; }
      return true;
    }, IntPtr.Zero);
    return best;
  }

  public static void HardenHwnd(long rawHwnd) {
    IntPtr h = new IntPtr(rawHwnd);
    if (h == IntPtr.Zero || !IsWindow(h)) return;
    SetWindowTextW(h, "");
    uint st = unchecked((uint)GetWindowLongPtr64(h, GWL_STYLE).ToInt64());
    uint strip = WS_CAPTION | WS_BORDER | WS_DLGFRAME | WS_THICKFRAME | WS_SYSMENU | WS_MINIMIZEBOX | WS_MAXIMIZEBOX;
    uint newSt = (st & ~strip) | WS_POPUP;
    SetWindowLongPtr64(h, GWL_STYLE, new IntPtr(unchecked((long)newSt)));
    uint ex = unchecked((uint)GetWindowLongPtr64(h, GWL_EXSTYLE).ToInt64());
    uint newEx = (ex | WS_EX_TOOLWINDOW) & ~WS_EX_APPWINDOW;
    SetWindowLongPtr64(h, GWL_EXSTYLE, new IntPtr(unchecked((long)newEx)));
    int noRound = DWMWCP_DONOTROUND;
    DwmSetWindowAttribute(h, DWMWA_WINDOW_CORNER_PREFERENCE, ref noRound, sizeof(int));
    SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0004 | 0x0010 | 0x0020);
  }

  public static bool IsWindowFullscreen(IntPtr h, string cls) {
    if (h == IntPtr.Zero || !IsWindowVisible(h)) return false;
    if (cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd" || cls == "Shell_SecondaryTrayWnd") return false;
    RECT r;
    if (!GetWindowRect(h, out r)) return false;
    IntPtr mon = MonitorFromWindow(h, 2);
    if (mon == IntPtr.Zero) return false;
    MONITORINFO mi = new MONITORINFO();
    mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(mon, ref mi)) return false;
    int mw = mi.rcMonitor.R - mi.rcMonitor.L;
    int mh = mi.rcMonitor.B - mi.rcMonitor.T;
    if (mw < 400 || mh < 400) return false;
    return (r.L <= mi.rcMonitor.L && r.T <= mi.rcMonitor.T && r.R >= mi.rcMonitor.R && r.B >= mi.rcMonitor.B);
  }

  public static void ReleaseModifiers() {
    // Wait up to 360ms for physical Alt/Shift/Win release
    for (int i = 0; i < 24; i++) {
      bool altDown = (GetAsyncKeyState(0x12) & 0x8000) != 0;
      bool shfDown = (GetAsyncKeyState(0x10) & 0x8000) != 0;
      if (!altDown && !shfDown) break;
      Thread.Sleep(15);
    }
    // Tap unassigned mask key 0xE8 BEFORE releasing Alt so Windows NEVER activates app Menu Bar (File/Edit) and NEVER loses text selection!
    bool anyAlt = ((GetAsyncKeyState(0x12) & 0x8000) != 0) || ((GetAsyncKeyState(0xA4) & 0x8000) != 0) || ((GetAsyncKeyState(0xA5) & 0x8000) != 0);
    if (anyAlt) {
      keybd_event(0xE8, 0, 0, UIntPtr.Zero);
      keybd_event(0xE8, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    }
    byte[] mods = new byte[] { 0x12, 0xA4, 0xA5, 0x10, 0xA0, 0xA1, 0x5B, 0x5C };
    foreach (byte vk in mods) {
      if ((GetAsyncKeyState(vk) & 0x8000) != 0) {
        keybd_event(vk, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
      }
    }
  }

  public static long CopySelection() {
    IntPtr fg = GetForegroundWindow();
    ReleaseModifiers();
    Thread.Sleep(24);
    // Ctrl + C
    keybd_event(0x11, 0, 0, UIntPtr.Zero);
    keybd_event(0x43, 0, 0, UIntPtr.Zero);
    Thread.Sleep(22);
    keybd_event(0x43, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    keybd_event(0x11, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    Thread.Sleep(75);
    return fg.ToInt64();
  }

  public static bool PasteToWindow(long rawHwnd) {
    IntPtr h = new IntPtr(rawHwnd);
    if (h == IntPtr.Zero || !IsWindow(h)) return false;
    if (IsIconic(h)) ShowWindow(h, 9);
    BringWindowToTop(h);
    SetForegroundWindow(h);
    Thread.Sleep(65);
    ReleaseModifiers();
    // Ctrl + V
    keybd_event(0x11, 0, 0, UIntPtr.Zero);
    keybd_event(0x56, 0, 0, UIntPtr.Zero);
    Thread.Sleep(18);
    keybd_event(0x56, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    keybd_event(0x11, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
    return true;
  }

  public static void TapKey(byte vk, int count) {
    int n = Math.Max(1, Math.Min(25, count));
    for (int i = 0; i < n; i++) {
      keybd_event(vk, 0, 0, UIntPtr.Zero);
      keybd_event(vk, 0, KEYEVENTF_KEYUP, UIntPtr.Zero);
      if (n > 1) Thread.Sleep(12);
    }
  }
}
"@

function Reply([string]$text) { [Console]::Out.WriteLine($text); [Console]::Out.Flush() }
function Hwnd([string]$text) { return [IntPtr][int64]$text }

function Escape-Json([string]$s) {
  if ($null -eq $s) { return "" }
  return $s.Replace('\', '\\').Replace('"', '\"').Replace("`r", " ").Replace("`n", " ").Replace("`t", " ")
}

function Find-ChromeWindow([string]$profile) {
  $norm = $profile.Replace("/", "\").TrimEnd("\").ToLowerInvariant()
  for ($i = 0; $i -lt 120; $i++) {
    $procs = Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe' OR Name='brave.exe'" -ErrorAction SilentlyContinue |
      Where-Object {
        $_.CommandLine -and
        $_.CommandLine.Replace("/", "\").ToLowerInvariant().Contains($norm) -and
        -not $_.CommandLine.Contains("--type=")
      }
    foreach ($p in $procs) {
      $h = [AgyChromeWin]::FindTopWindow([uint32]$p.ProcessId)
      if ($h -ne [IntPtr]::Zero) { return $h }
    }
    Start-Sleep -Milliseconds 100
  }
  throw "Không tìm thấy cửa sổ Chrome của profile này."
}

while ($true) {
  $line = [Console]::In.ReadLine()
  if ($null -eq $line) { break }
  try {
    $f = $line.Split("`t")
    switch ($f[0]) {
      "FIND" {
        $h = Find-ChromeWindow $f[1]
        Reply ("OK " + [int64]$h)
      }
      "SHOW" {
        $h = Hwnd $f[1]
        if (-not [AgyChromeWin]::IsWindow($h)) { throw "HWND không còn tồn tại." }
        $x = [int]$f[2]; $y = [int]$f[3]; $w = [int]$f[4]; $hh = [int]$f[5]
        [AgyChromeWin]::ShowWindow($h, 9) | Out-Null
        [AgyChromeWin]::SetWindowPos($h, [IntPtr]::Zero, $x, $y, $w, $hh, 0x0040) | Out-Null
        [AgyChromeWin]::BringWindowToTop($h) | Out-Null
        [AgyChromeWin]::SetForegroundWindow($h) | Out-Null
        Reply "OK"
      }
      "HIDE" {
        $h = Hwnd $f[1]
        if (-not [AgyChromeWin]::IsWindow($h)) { Reply "OK"; break }
        [AgyChromeWin]::ShowWindow($h, 0) | Out-Null
        [AgyChromeWin]::SetWindowPos($h, [IntPtr]::Zero, -30000, -30000, 0, 0, 0x0015) | Out-Null
        Reply "OK"
      }
      "STATE" {
        $h = Hwnd $f[1]
        if (-not [AgyChromeWin]::IsWindow($h)) { throw "HWND không còn tồn tại." }
        $vis = if ([AgyChromeWin]::IsWindowVisible($h)) { 1 } else { 0 }
        $r = New-Object AgyChromeWin+RECT
        [AgyChromeWin]::GetWindowRect($h, [ref]$r) | Out-Null
        Reply ("OK " + $vis + " " + $r.L + " " + $r.T + " " + ($r.R - $r.L) + " " + ($r.B - $r.T))
      }
      "CLOSE" {
        $h = Hwnd $f[1]
        if ([AgyChromeWin]::IsWindow($h)) {
          [AgyChromeWin]::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
        }
        Reply "OK"
      }
      "FG_INFO" {
        $ignorePid = if ($f.Length -gt 1 -and $f[1] -match '^\d+$') { [uint32]$f[1] } else { [uint32]0 }
        $h = [AgyChromeWin]::GetForegroundWindow()
        if ($h -eq [IntPtr]::Zero) {
          Reply 'OK {"hwnd":0,"pid":0,"proc":"","cls":"","title":"","fullscreen":false}'
          break
        }
        $wpid = [uint32]0
        [AgyChromeWin]::GetWindowThreadProcessId($h, [ref]$wpid) | Out-Null
        $sbTitle = New-Object System.Text.StringBuilder 260
        [AgyChromeWin]::GetWindowTextW($h, $sbTitle, 260) | Out-Null
        $sbCls = New-Object System.Text.StringBuilder 128
        [AgyChromeWin]::GetClassNameW($h, $sbCls, 128) | Out-Null
        $cls = $sbCls.ToString()
        $procName = ""
        try {
          if ($wpid -gt 0) { $procName = (Get-Process -Id $wpid -ErrorAction SilentlyContinue).ProcessName }
        } catch {}
        $isSelf = ($ignorePid -gt 0 -and $wpid -eq $ignorePid) -or ($procName -ieq "PATEEEZ")
        $fs = (-not $isSelf) -and [AgyChromeWin]::IsWindowFullscreen($h, $cls)
        $fsBool = if ($fs) { "true" } else { "false" }
        $selfBool = if ($isSelf) { "true" } else { "false" }
        $json = '{"hwnd":' + [int64]$h + ',"pid":' + $wpid + ',"proc":"' + (Escape-Json $procName) + '","cls":"' + (Escape-Json $cls) + '","title":"' + (Escape-Json $sbTitle.ToString()) + '","fullscreen":' + $fsBool + ',"isSelf":' + $selfBool + '}'
        Reply ("OK " + $json)
      }
      "COPY_SEL" {
        $fg = [AgyChromeWin]::CopySelection()
        Reply ("OK " + $fg)
      }
      "PASTE_TO" {
        $target = [int64]$f[1]
        $ok = [AgyChromeWin]::PasteToWindow($target)
        if ($ok) { Reply "OK" } else { Reply "ERR Cửa sổ đích không còn mở." }
      }
      "MEDIA_KEY" {
        $vk = [byte][int]$f[1]
        $cnt = if ($f.Length -gt 2) { [int]$f[2] } else { 1 }
        [AgyChromeWin]::TapKey($vk, $cnt)
        Reply "OK"
      }
      "HARDEN" {
        foreach ($part in ($f[1] -split ',')) {
          $trim = $part.Trim()
          if ($trim -match '^\d+$') { [AgyChromeWin]::HardenHwnd([int64]$trim) }
        }
        Reply "OK"
      }
      "QUIT" { Reply "OK"; exit 0 }
      default { Reply ("ERR lệnh không hợp lệ: " + $f[0]) }
    }
  } catch {
    Reply ("ERR " + $_.Exception.Message)
  }
}
