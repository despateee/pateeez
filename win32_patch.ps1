param(
  [string]$Hwnds = ""
)

if (-not $Hwnds) { exit 0 }

Add-Type @"
using System;
using System.Runtime.InteropServices;

public class PateeezWin32 {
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

  const uint WS_EX_TOPMOST    = 0x00000008;
  const uint WS_EX_TOOLWINDOW = 0x00000080;
  const uint WS_EX_APPWINDOW  = 0x00040000;

  const uint SWP_NOSIZE       = 0x0001;
  const uint SWP_NOMOVE       = 0x0002;
  const uint SWP_NOACTIVATE   = 0x0010;
  const uint SWP_FRAMECHANGED = 0x0020;

  static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);

  const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
  const int DWMWCP_DONOTROUND = 1;

  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")]
  static extern IntPtr GetWindowLongPtr64(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")]
  static extern IntPtr SetWindowLongPtr64(IntPtr hWnd, int nIndex, IntPtr dwNewLong);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)]
  static extern bool SetWindowTextW(IntPtr hWnd, string lpString);
  [DllImport("user32.dll")]
  static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("dwmapi.dll")]
  static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);
  [DllImport("user32.dll")]
  static extern bool IsWindow(IntPtr hWnd);

  public static void Harden(long rawHwnd) {
    IntPtr h = new IntPtr(rawHwnd);
    if (h == IntPtr.Zero || !IsWindow(h)) return;

    // 1. Clear window title at kernel level
    SetWindowTextW(h, "");

    // 2. Enforce pure WS_POPUP (strip all caption/border/frame bits)
    uint st = unchecked((uint)GetWindowLongPtr64(h, GWL_STYLE).ToInt64());
    uint strip = WS_CAPTION | WS_BORDER | WS_DLGFRAME | WS_THICKFRAME | WS_SYSMENU | WS_MINIMIZEBOX | WS_MAXIMIZEBOX;
    uint newSt = (st & ~strip) | WS_POPUP;
    SetWindowLongPtr64(h, GWL_STYLE, new IntPtr(unchecked((long)newSt)));

    // 3. Enforce WS_EX_TOOLWINDOW + WS_EX_TOPMOST
    uint ex = unchecked((uint)GetWindowLongPtr64(h, GWL_EXSTYLE).ToInt64());
    uint newEx = (ex | WS_EX_TOOLWINDOW | WS_EX_TOPMOST) & ~WS_EX_APPWINDOW;
    SetWindowLongPtr64(h, GWL_EXSTYLE, new IntPtr(unchecked((long)newEx)));

    // 4. Disable Win11 native rounded border ring (keep DWM enabled — NEVER disable DWM NC policy!)
    int noRound = DWMWCP_DONOTROUND;
    DwmSetWindowAttribute(h, DWMWA_WINDOW_CORNER_PREFERENCE, ref noRound, sizeof(int));

    // 5. Commit frame update & enforce TopMost Z-order without stealing focus
    SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_FRAMECHANGED);
  }
}
"@

foreach ($part in ($Hwnds -split ',')) {
  $trim = $part.Trim()
  if ($trim -match '^\d+$') {
    [PateeezWin32]::Harden([int64]$trim)
  }
}
