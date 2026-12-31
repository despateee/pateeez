# Win32 Persistent OS Bridge for PATEEEZ V2.1.1 (Browser CDP + Foreground Sensor + Fullscreen Zen + Copy/Paste/Media + WS_POPUP Harden + TopMost Keep-Alive)
# Protocol: TAB-separated lines over stdin -> single UTF-8 reply "OK ..." or "ERR ...":
#   FIND <profileDir>               -> "OK <hwnd>"
#   SHOW <hwnd> <x> <y> <w> <h>     -> show window, bring to front
#   HIDE <hwnd>                     -> hide completely off-screen
#   STATE <hwnd>                    -> "OK <visible:0|1> <L> <T> <W> <H>"
#   CLOSE <hwnd>                    -> post WM_CLOSE
#   FG_INFO <ignorePid>             -> "OK <json>" (hwnd, pid, proc, cls, title, fullscreen, isSelf)
#   COPY_SEL                        -> release Alt/Win safely + Ctrl+C -> "OK <hwnd>"
#   PASTE_TO <hwnd>                 -> focus target <hwnd> + Ctrl+V -> "OK"
#   MEDIA_KEY <vk> <count>          -> send media/volume key -> "OK"
#   HARDEN <hwnd1,hwnd2,...>        -> enforce WS_POPUP + WS_EX_TOOLWINDOW + WS_EX_TOPMOST + disable Win11 rounding -> "OK"
#   TOPMOST <hwnd1,hwnd2,...>       -> silent SetWindowPos(HWND_TOPMOST, SWP_NOACTIVATE) -> "OK"
#   MOUSE_BTN                       -> "OK <bitmask: 0=none, 1=L, 2=R, 3=both>"
#   LUMA <x> <y> <w> <h>            -> "OK <0..255 avg screen luminance at rect>"
#   BACKDROP <x> <y> <w> <h> [maxW] -> "OK <luma> data:image/jpeg;base64,<downscaled frosted backdrop>"
#   SNAP_FILE <x> <y> <w> <h> <bmp> -> "OK <w> <h>" (instant GDI capture cached in RAM + lossless BMP preview)
#   CROP_SNAP <sx> <sy> <sw> <sh> <png> -> "OK <thumbDataUrl>" (crop RAM bitmap -> PNG + tiny thumb, frees RAM)
#   CLEAR_SNAP                      -> "OK" (frees RAM bitmap)
#   OCR_FILE <imgPath>              -> "OK <single-line local Windows.Media.Ocr text>"
#   PROC_MATCH <csv_names>          -> "OK <matched_csv>" (fast <2ms running game/launcher scanner, Vanguard-safe)
#   QUIT
$ErrorActionPreference = "Stop"
$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8
Add-Type -AssemblyName System.Drawing

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.IO;
using System.Text;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Diagnostics;
using System.Threading;
using System.Runtime.InteropServices;

public class PtzWinBridge {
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
  const uint WS_EX_TOPMOST    = 0x00000008;
  const uint WS_EX_TOOLWINDOW = 0x00000080;
  const uint WS_EX_APPWINDOW  = 0x00040000;

  const int DWMWA_WINDOW_CORNER_PREFERENCE = 33;
  const int DWMWCP_DONOTROUND = 1;
  const uint KEYEVENTF_KEYUP = 0x0002;

  static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);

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
  [DllImport("user32.dll")] public static extern IntPtr GetDC(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern int ReleaseDC(IntPtr hWnd, IntPtr hDC);
  [DllImport("gdi32.dll")] public static extern IntPtr CreateCompatibleDC(IntPtr hdc);
  [DllImport("gdi32.dll")] public static extern IntPtr CreateCompatibleBitmap(IntPtr hdc, int nWidth, int nHeight);
  [DllImport("gdi32.dll")] public static extern IntPtr SelectObject(IntPtr hdc, IntPtr hgdiobj);
  [DllImport("gdi32.dll")] public static extern int SetStretchBltMode(IntPtr hdc, int mode);
  [DllImport("gdi32.dll")] public static extern bool StretchBlt(IntPtr hdcDest, int xDest, int yDest, int wDest, int hDest, IntPtr hdcSrc, int xSrc, int ySrc, int wSrc, int hSrc, int rop);
  [DllImport("gdi32.dll")] public static extern uint GetPixel(IntPtr hdc, int x, int y);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
  [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr hObject);
  [DllImport("gdi32.dll")] public static extern bool DeleteDC(IntPtr hdc);
  [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr dpiContext);

  public static void EnablePerMonitorDpi() {
    try { SetProcessDpiAwarenessContext(new IntPtr(-4)); } catch {}
  }

  static Bitmap _snipBmp = null;

  public static void ClearSnipCache() {
    if (_snipBmp != null) {
      try { _snipBmp.Dispose(); } catch {}
      _snipBmp = null;
    }
  }

  // Zero-compression GDI screen snap (~20-40ms): caches lossless Bitmap in RAM & writes fast BMP for GPU display
  public static string SnapScreenToFile(int x, int y, int w, int h, string outBmpPath) {
    ClearSnipCache();
    int sw = Math.Max(16, w);
    int sh = Math.Max(16, h);
    var bmp = new Bitmap(sw, sh, PixelFormat.Format24bppRgb);
    using (var g = Graphics.FromImage(bmp)) {
      g.CopyFromScreen(x, y, 0, 0, new Size(sw, sh), CopyPixelOperation.SourceCopy);
    }
    bmp.Save(outBmpPath, ImageFormat.Bmp);
    _snipBmp = bmp;
    return sw.ToString() + " " + sh.ToString();
  }

  // Instant RAM crop (~5-15ms): saves lossless PNG + returns tiny <=220px JPEG thumb for HUD, then frees RAM cache
  public static string CropSnipToFile(int sx, int sy, int sw, int sh, string outPngPath) {
    if (_snipBmp == null) throw new Exception("No cached snap bitmap.");
    try {
      int cx = Math.Max(0, Math.Min(_snipBmp.Width - 1, sx));
      int cy = Math.Max(0, Math.Min(_snipBmp.Height - 1, sy));
      int cw = Math.Max(1, Math.Min(_snipBmp.Width - cx, sw));
      int ch = Math.Max(1, Math.Min(_snipBmp.Height - cy, sh));
      using (var crop = new Bitmap(cw, ch, PixelFormat.Format24bppRgb)) {
        using (var g = Graphics.FromImage(crop)) {
          g.DrawImage(_snipBmp, new Rectangle(0, 0, cw, ch), new Rectangle(cx, cy, cw, ch), GraphicsUnit.Pixel);
        }
        crop.Save(outPngPath, ImageFormat.Png);
        int maxThumb = 220;
        double ratio = Math.Min(1.0, (double)maxThumb / Math.Max(cw, ch));
        int tw = Math.Max(16, (int)Math.Round(cw * ratio));
        int th = Math.Max(16, (int)Math.Round(ch * ratio));
        using (var thumb = new Bitmap(tw, th, PixelFormat.Format24bppRgb)) {
          using (var gt = Graphics.FromImage(thumb)) {
            gt.InterpolationMode = InterpolationMode.HighQualityBilinear;
            gt.DrawImage(crop, 0, 0, tw, th);
          }
          ImageCodecInfo jpgEnc = null;
          foreach (var enc in ImageCodecInfo.GetImageEncoders()) {
            if (enc.MimeType == "image/jpeg") { jpgEnc = enc; break; }
          }
          using (var ms = new MemoryStream()) {
            if (jpgEnc != null) {
              using (var ep = new EncoderParameters(1)) {
                ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 80L);
                thumb.Save(ms, jpgEnc, ep);
              }
            } else {
              thumb.Save(ms, ImageFormat.Jpeg);
            }
            return "data:image/jpeg;base64," + Convert.ToBase64String(ms.ToArray());
          }
        }
      }
    } finally {
      ClearSnipCache();
    }
  }

  // Fast ~6ms desktop backdrop capture + average luminance for true VisionOS behind-window frosted glass!
  public static string SampleBackdrop(int x, int y, int w, int h, int maxW) {
    int sw = Math.Max(16, w);
    int sh = Math.Max(16, h);
    int tw = Math.Max(24, Math.Min(maxW > 0 ? maxW : 240, sw));
    int th = Math.Max(16, (int)Math.Round((double)sh * tw / sw));
    try {
      using (var raw = new Bitmap(sw, sh, PixelFormat.Format24bppRgb)) {
        using (var gRaw = Graphics.FromImage(raw)) {
          gRaw.CopyFromScreen(x, y, 0, 0, new Size(sw, sh), CopyPixelOperation.SourceCopy);
        }
        using (var small = new Bitmap(tw, th, PixelFormat.Format24bppRgb)) {
          using (var gSmall = Graphics.FromImage(small)) {
            gSmall.InterpolationMode = InterpolationMode.HighQualityBilinear;
            gSmall.DrawImage(raw, 0, 0, tw, th);
          }
          long sum = 0; int cnt = 0;
          int stepX = Math.Max(1, tw / 6);
          int stepY = Math.Max(1, th / 6);
          for (int ix = stepX / 2; ix < tw; ix += stepX) {
            for (int iy = stepY / 2; iy < th; iy += stepY) {
              Color c = small.GetPixel(ix, iy);
              sum += (c.R * 299 + c.G * 587 + c.B * 114) / 1000;
              cnt++;
            }
          }
          int luma = cnt > 0 ? (int)(sum / cnt) : 30;
          ImageCodecInfo jpgEnc = null;
          foreach (var enc in ImageCodecInfo.GetImageEncoders()) {
            if (enc.MimeType == "image/jpeg") { jpgEnc = enc; break; }
          }
          using (var ms = new MemoryStream()) {
            if (jpgEnc != null) {
              using (var ep = new EncoderParameters(1)) {
                ep.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 70L);
                small.Save(ms, jpgEnc, ep);
              }
            } else {
              small.Save(ms, ImageFormat.Jpeg);
            }
            return luma.ToString() + " data:image/jpeg;base64," + Convert.ToBase64String(ms.ToArray());
          }
        }
      }
    } catch {
      return SampleRectLuma(x, y, sw, sh).ToString() + " ";
    }
  }

  // Single-DWM-sync (~8ms) 8-point perimeter ring RGB + trimmed-mean luminance probe (1 StretchBlt HALFTONE into 16x16 RAM bitmap!)
  public static string SampleRingSurface(int cx, int cy, int radius) {
    IntPtr scrDc = GetDC(IntPtr.Zero);
    if (scrDc == IntPtr.Zero) return "30 18 22 36";
    IntPtr memDc = IntPtr.Zero;
    IntPtr bmp = IntPtr.Zero;
    IntPtr oldObj = IntPtr.Zero;
    try {
      int vx = GetSystemMetrics(76);
      int vy = GetSystemMetrics(77);
      int vw = Math.Max(640, GetSystemMetrics(78));
      int vh = Math.Max(480, GetSystemMetrics(79));
      int r = Math.Max(40, Math.Min(180, radius));
      int sx = Math.Max(vx, Math.Min(vx + vw - r * 2, cx - r));
      int sy = Math.Max(vy, Math.Min(vy + vh - r * 2, cy - r));
      int sw = Math.Max(32, Math.Min(vw, r * 2));
      int sh = Math.Max(32, Math.Min(vh, r * 2));

      memDc = CreateCompatibleDC(scrDc);
      bmp = CreateCompatibleBitmap(scrDc, 16, 16);
      oldObj = SelectObject(memDc, bmp);
      SetStretchBltMode(memDc, 4); // HALFTONE preserves true colors & white backgrounds!
      StretchBlt(memDc, 0, 0, 16, 16, scrDc, sx, sy, sw, sh, 0x00CC0020);

      int[,] pts = new int[,] { {15,8}, {13,13}, {8,15}, {2,13}, {0,8}, {2,2}, {8,0}, {13,2} };
      int[] lumas = new int[8];
      int[] rs = new int[8];
      int[] gs = new int[8];
      int[] bs = new int[8];
      int n = 0;
      for (int i = 0; i < 8; i++) {
        uint c = GetPixel(memDc, pts[i, 0], pts[i, 1]);
        if (c == 0xFFFFFFFF) continue;
        int cr = (int)(c & 0xFF);
        int cg = (int)((c >> 8) & 0xFF);
        int cb = (int)((c >> 16) & 0xFF);
        lumas[n] = (cr * 299 + cg * 587 + cb * 114) / 1000;
        rs[n] = cr; gs[n] = cg; bs[n] = cb;
        n++;
      }
      if (n == 0) return "30 18 22 36";
      int minIdx = -1, maxIdx = -1;
      if (n >= 4) {
        int lo = 999, hi = -1;
        for (int i = 0; i < n; i++) {
          if (lumas[i] < lo) { lo = lumas[i]; minIdx = i; }
          if (lumas[i] > hi) { hi = lumas[i]; maxIdx = i; }
        }
      }
      long sumL = 0, sumR = 0, sumG = 0, sumB = 0; int cnt = 0;
      for (int i = 0; i < n; i++) {
        if (n >= 4 && (i == minIdx || i == maxIdx) && minIdx != maxIdx) continue;
        sumL += lumas[i]; sumR += rs[i]; sumG += gs[i]; sumB += bs[i];
        cnt++;
      }
      if (cnt == 0) { sumL = lumas[0]; sumR = rs[0]; sumG = gs[0]; sumB = bs[0]; cnt = 1; }
      return (sumL / cnt) + " " + (sumR / cnt) + " " + (sumG / cnt) + " " + (sumB / cnt);
    } catch {
      return "30 18 22 36";
    } finally {
      if (oldObj != IntPtr.Zero && memDc != IntPtr.Zero) SelectObject(memDc, oldObj);
      if (bmp != IntPtr.Zero) DeleteObject(bmp);
      if (memDc != IntPtr.Zero) DeleteDC(memDc);
      ReleaseDC(IntPtr.Zero, scrDc);
    }
  }

  // Single-call 4x4 HALFTONE StretchBlt luminance probe (~4ms) for automatic Light/Dark sheer glass adaptation
  public static int SampleRectLuma(int x, int y, int w, int h) {
    IntPtr scrDc = GetDC(IntPtr.Zero);
    if (scrDc == IntPtr.Zero) return 30;
    IntPtr memDc = IntPtr.Zero;
    IntPtr bmp = IntPtr.Zero;
    IntPtr oldObj = IntPtr.Zero;
    try {
      memDc = CreateCompatibleDC(scrDc);
      bmp = CreateCompatibleBitmap(scrDc, 4, 4);
      oldObj = SelectObject(memDc, bmp);
      SetStretchBltMode(memDc, 4); // HALFTONE avoids default BLACKONWHITE darkening white pages with thin text!
      int sw = Math.Max(4, w);
      int sh = Math.Max(4, h);
      StretchBlt(memDc, 0, 0, 4, 4, scrDc, x, y, sw, sh, 0x00CC0020);
      long sum = 0; int cnt = 0;
      for (int ix = 0; ix < 4; ix++) {
        for (int iy = 0; iy < 4; iy++) {
          uint c = GetPixel(memDc, ix, iy);
          if (c == 0xFFFFFFFF) continue;
          int r = (int)(c & 0xFF);
          int g = (int)((c >> 8) & 0xFF);
          int b = (int)((c >> 16) & 0xFF);
          sum += (r * 299 + g * 587 + b * 114) / 1000;
          cnt++;
        }
      }
      return cnt > 0 ? (int)(sum / cnt) : 30;
    } catch {
      return 30;
    } finally {
      if (oldObj != IntPtr.Zero && memDc != IntPtr.Zero) SelectObject(memDc, oldObj);
      if (bmp != IntPtr.Zero) DeleteObject(bmp);
      if (memDc != IntPtr.Zero) DeleteDC(memDc);
      ReleaseDC(IntPtr.Zero, scrDc);
    }
  }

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
    uint newEx = (ex | WS_EX_TOOLWINDOW | WS_EX_TOPMOST) & ~WS_EX_APPWINDOW;
    SetWindowLongPtr64(h, GWL_EXSTYLE, new IntPtr(unchecked((long)newEx)));
    int noRound = DWMWCP_DONOTROUND;
    DwmSetWindowAttribute(h, DWMWA_WINDOW_CORNER_PREFERENCE, ref noRound, sizeof(int));
    // Re-assert HWND_TOPMOST without stealing focus (SWP_NOSIZE|SWP_NOMOVE|SWP_NOACTIVATE|SWP_FRAMECHANGED)
    SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010 | 0x0020);
  }

  public static void EnsureTopmost(long rawHwnd) {
    IntPtr h = new IntPtr(rawHwnd);
    if (h == IntPtr.Zero || !IsWindow(h) || !IsWindowVisible(h)) return;
    SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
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
    for (int i = 0; i < 24; i++) {
      bool altDown = (GetAsyncKeyState(0x12) & 0x8000) != 0;
      bool shfDown = (GetAsyncKeyState(0x10) & 0x8000) != 0;
      if (!altDown && !shfDown) break;
      Thread.Sleep(15);
    }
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

  public static int MouseButtonsState() {
    int mask = 0;
    if ((GetAsyncKeyState(0x01) & 0x8000) != 0) mask |= 1;
    if ((GetAsyncKeyState(0x02) & 0x8000) != 0) mask |= 2;
    return mask;
  }

  public static int AreAllKeysDown(string csvVks) {
    if (string.IsNullOrWhiteSpace(csvVks)) return 0;
    bool any = false;
    foreach (var part in csvVks.Split(',')) {
      int vk;
      if (int.TryParse(part.Trim(), out vk) && vk > 0) {
        any = true;
        if ((GetAsyncKeyState(vk) & 0x8000) == 0) return 0;
      }
    }
    return any ? 1 : 0;
  }

  // Fast <2ms process scanner using Process.GetProcesses() (does not require elevation or MainModule)
  public static string MatchRunningProcs(string csvNames) {
    if (string.IsNullOrWhiteSpace(csvNames)) return "";
    var wanted = new System.Collections.Generic.HashSet<string>(StringComparer.OrdinalIgnoreCase);
    foreach (var item in csvNames.Split(',')) {
      var tr = item.Trim();
      if (tr.Length > 0) wanted.Add(tr);
    }
    var found = new System.Collections.Generic.HashSet<string>(StringComparer.OrdinalIgnoreCase);
    try {
      foreach (var p in Process.GetProcesses()) {
        try {
          string pn = p.ProcessName;
          if (!string.IsNullOrEmpty(pn) && wanted.Contains(pn)) {
            found.Add(pn.ToLowerInvariant());
          }
        } catch {} finally {
          try { p.Dispose(); } catch {}
        }
      }
    } catch {}
    return string.Join(",", found);
  }
}
"@

$script:OcrEngine = $null
$script:OcrInitTried = $false
[PtzWinBridge]::EnablePerMonitorDpi()

function Await-WinRtOp($winRtOp, [Type]$resultType) {
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]
  $netTask = $asTaskGeneric.MakeGenericMethod($resultType).Invoke($null, @($winRtOp))
  $netTask.Wait(4500) | Out-Null
  return $netTask.Result
}

function Read-OcrFromFile([string]$imgPath) {
  if ([string]::IsNullOrWhiteSpace($imgPath) -or -not (Test-Path -LiteralPath $imgPath)) { return "" }
  $fullPath = [System.IO.Path]::GetFullPath($imgPath)
  try {
    if (-not $script:OcrInitTried) {
      $script:OcrInitTried = $true
      Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
      [Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime] | Out-Null
      [Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime] | Out-Null
      [Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime] | Out-Null
      $script:OcrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
      if ($null -eq $script:OcrEngine) {
        $langs = [Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages
        if ($langs.Count -gt 0) { $script:OcrEngine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($langs[0]) }
      }
    }
    if ($null -eq $script:OcrEngine) { return "" }
    $sf = Await-WinRtOp ([Windows.Storage.StorageFile]::GetFileFromPathAsync($fullPath)) ([Windows.Storage.StorageFile])
    $stream = Await-WinRtOp ($sf.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    try {
      $decoder = Await-WinRtOp ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
      $bmp = Await-WinRtOp ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
      try {
        $res = Await-WinRtOp ($script:OcrEngine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
        $txt = if ($res -and $res.Text) { $res.Text } else { "" }
        return ($txt -replace "[\r\n\t]+", " ").Trim()
      } finally {
        if ($bmp) { $bmp.Dispose() }
      }
    } finally {
      if ($stream) { $stream.Dispose() }
    }
  } catch {
    return ""
  }
}

function Reply([string]$text) { [Console]::Out.WriteLine($text); [Console]::Out.Flush() }
function Hwnd([string]$text) { return [IntPtr][int64]$text }

function Escape-Json([string]$s) {
  if ($null -eq $s) { return "" }
  return $s.Replace('\', '\\').Replace('"', '\"').Replace("`r", " ").Replace("`n", " ").Replace("`t", " ")
}

function Find-ChromeWindow([string]$profile) {
  $norm = $profile.Replace("/", "\").TrimEnd("\").ToLowerInvariant()
  for ($i = 0; $i -lt 120; $i++) {
    $procs = Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe' OR Name='brave.exe' OR Name='browser.exe' OR Name='vivaldi.exe' OR Name='opera.exe'" -ErrorAction SilentlyContinue |
      Where-Object {
        $_.CommandLine -and
        $_.CommandLine.Replace("/", "\").ToLowerInvariant().Contains($norm) -and
        -not $_.CommandLine.Contains("--type=")
      }
    foreach ($p in $procs) {
      $h = [PtzWinBridge]::FindTopWindow([uint32]$p.ProcessId)
      if ($h -ne [IntPtr]::Zero) { return $h }
    }
    Start-Sleep -Milliseconds 100
  }
  throw "Browser window for this profile not found."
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
        if (-not [PtzWinBridge]::IsWindow($h)) { throw "HWND no longer exists." }
        $x = [int]$f[2]; $y = [int]$f[3]; $w = [int]$f[4]; $hh = [int]$f[5]
        [PtzWinBridge]::ShowWindow($h, 9) | Out-Null
        [PtzWinBridge]::SetWindowPos($h, [IntPtr]::Zero, $x, $y, $w, $hh, 0x0040) | Out-Null
        [PtzWinBridge]::BringWindowToTop($h) | Out-Null
        [PtzWinBridge]::SetForegroundWindow($h) | Out-Null
        Reply "OK"
      }
      "HIDE" {
        $h = Hwnd $f[1]
        if (-not [PtzWinBridge]::IsWindow($h)) { Reply "OK"; break }
        [PtzWinBridge]::ShowWindow($h, 0) | Out-Null
        [PtzWinBridge]::SetWindowPos($h, [IntPtr]::Zero, -30000, -30000, 0, 0, 0x0015) | Out-Null
        Reply "OK"
      }
      "STATE" {
        $h = Hwnd $f[1]
        if (-not [PtzWinBridge]::IsWindow($h)) { throw "HWND no longer exists." }
        $vis = if ([PtzWinBridge]::IsWindowVisible($h)) { 1 } else { 0 }
        $r = New-Object PtzWinBridge+RECT
        [PtzWinBridge]::GetWindowRect($h, [ref]$r) | Out-Null
        Reply ("OK " + $vis + " " + $r.L + " " + $r.T + " " + ($r.R - $r.L) + " " + ($r.B - $r.T))
      }
      "CLOSE" {
        $h = Hwnd $f[1]
        if ([PtzWinBridge]::IsWindow($h)) {
          [PtzWinBridge]::PostMessage($h, 0x0010, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
        }
        Reply "OK"
      }
      "FG_INFO" {
        $ignorePid = if ($f.Length -gt 1 -and $f[1] -match '^\d+$') { [uint32]$f[1] } else { [uint32]0 }
        $h = [PtzWinBridge]::GetForegroundWindow()
        if ($h -eq [IntPtr]::Zero) {
          Reply 'OK {"hwnd":0,"pid":0,"proc":"","cls":"","title":"","fullscreen":false,"isSelf":false}'
          break
        }
        $wpid = [uint32]0
        [PtzWinBridge]::GetWindowThreadProcessId($h, [ref]$wpid) | Out-Null
        $sbTitle = New-Object System.Text.StringBuilder 260
        [PtzWinBridge]::GetWindowTextW($h, $sbTitle, 260) | Out-Null
        $sbCls = New-Object System.Text.StringBuilder 128
        [PtzWinBridge]::GetClassNameW($h, $sbCls, 128) | Out-Null
        $cls = $sbCls.ToString()
        $procName = ""
        try {
          if ($wpid -gt 0) { $procName = (Get-Process -Id $wpid -ErrorAction SilentlyContinue).ProcessName }
        } catch {}
        $isSelf = ($ignorePid -gt 0 -and $wpid -eq $ignorePid) -or ($procName -ieq "PATEEEZ")
        $fs = (-not $isSelf) -and [PtzWinBridge]::IsWindowFullscreen($h, $cls)
        $fsBool = if ($fs) { "true" } else { "false" }
        $selfBool = if ($isSelf) { "true" } else { "false" }
        $rectJson = "null"
        if (-not $isSelf -and $cls -ne "Progman" -and $cls -ne "WorkerW" -and $cls -ne "Shell_TrayWnd" -and $cls -ne "Shell_SecondaryTrayWnd") {
          $fr = New-Object PtzWinBridge+RECT
          if ([PtzWinBridge]::GetWindowRect($h, [ref]$fr)) {
            $fw = $fr.R - $fr.L; $fh = $fr.B - $fr.T
            if ($fw -ge 160 -and $fh -ge 120) {
              $rectJson = '{"x":' + $fr.L + ',"y":' + $fr.T + ',"w":' + $fw + ',"h":' + $fh + '}'
            }
          }
        }
        $json = '{"hwnd":' + [int64]$h + ',"pid":' + $wpid + ',"proc":"' + (Escape-Json $procName) + '","cls":"' + (Escape-Json $cls) + '","title":"' + (Escape-Json $sbTitle.ToString()) + '","fullscreen":' + $fsBool + ',"isSelf":' + $selfBool + ',"rect":' + $rectJson + '}'
        Reply ("OK " + $json)
      }
      "COPY_SEL" {
        $fg = [PtzWinBridge]::CopySelection()
        Reply ("OK " + $fg)
      }
      "PASTE_TO" {
        $target = [int64]$f[1]
        $ok = [PtzWinBridge]::PasteToWindow($target)
        if ($ok) { Reply "OK" } else { Reply "ERR Target window closed." }
      }
      "MEDIA_KEY" {
        $vk = [byte][int]$f[1]
        $cnt = if ($f.Length -gt 2) { [int]$f[2] } else { 1 }
        [PtzWinBridge]::TapKey($vk, $cnt)
        Reply "OK"
      }
      "HARDEN" {
        foreach ($part in ($f[1] -split ',')) {
          $trim = $part.Trim()
          if ($trim -match '^\d+$') { [PtzWinBridge]::HardenHwnd([int64]$trim) }
        }
        Reply "OK"
      }
      "TOPMOST" {
        foreach ($part in ($f[1] -split ',')) {
          $trim = $part.Trim()
          if ($trim -match '^\d+$') { [PtzWinBridge]::EnsureTopmost([int64]$trim) }
        }
        Reply "OK"
      }
      "MOUSE_BTN" {
        Reply ("OK " + [PtzWinBridge]::MouseButtonsState())
      }
      "KEYS_DOWN" {
        $csv = if ($f.Length -gt 1) { $f[1] } else { "" }
        Reply ("OK " + [PtzWinBridge]::AreAllKeysDown($csv))
      }
      "LUMA" {
        $lx = [int]$f[1]; $ly = [int]$f[2]; $lw = [int]$f[3]; $lh = [int]$f[4]
        Reply ("OK " + [PtzWinBridge]::SampleRectLuma($lx, $ly, $lw, $lh))
      }
      "SURFACE" {
        $sx = [int]$f[1]; $sy = [int]$f[2]; $sr = if ($f.Length -gt 3) { [int]$f[3] } else { 78 }
        Reply ("OK " + [PtzWinBridge]::SampleRingSurface($sx, $sy, $sr))
      }
      "BACKDROP" {
        $bx = [int]$f[1]; $by = [int]$f[2]; $bw = [int]$f[3]; $bh = [int]$f[4]
        $mw = if ($f.Length -gt 5 -and $f[5] -match '^\d+$') { [int]$f[5] } else { 240 }
        Reply ("OK " + [PtzWinBridge]::SampleBackdrop($bx, $by, $bw, $bh, $mw))
      }
      "SNAP_FILE" {
        $sx = [int]$f[1]; $sy = [int]$f[2]; $sw = [int]$f[3]; $sh = [int]$f[4]; $outBmp = $f[5]
        Reply ("OK " + [PtzWinBridge]::SnapScreenToFile($sx, $sy, $sw, $sh, $outBmp))
      }
      "CROP_SNAP" {
        $cx = [int]$f[1]; $cy = [int]$f[2]; $cw = [int]$f[3]; $ch = [int]$f[4]; $outPng = $f[5]
        Reply ("OK " + [PtzWinBridge]::CropSnipToFile($cx, $cy, $cw, $ch, $outPng))
      }
      "CLEAR_SNAP" {
        [PtzWinBridge]::ClearSnipCache()
        Reply "OK"
      }
      "OCR_FILE" {
        $txt = Read-OcrFromFile $f[1]
        Reply ("OK " + $txt)
      }
      "PROC_MATCH" {
        $csv = if ($f.Length -gt 1) { $f[1] } else { "" }
        Reply ("OK " + [PtzWinBridge]::MatchRunningProcs($csv))
      }
      "QUIT" { Reply "OK"; exit 0 }
      default { Reply ("ERR invalid command: " + $f[0]) }
    }
  } catch {
    Reply ("ERR " + $_.Exception.Message)
  }
}
