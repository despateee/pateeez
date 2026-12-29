param(
  [int]$ToX = 0,
  [int]$ToY = 0,
  [int]$Steps = 22,
  [int]$HoldMs = 550
)

Add-Type @"
using System;
using System.Threading;
using System.Runtime.InteropServices;

public class PateeezHandTug {
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);

  public static void Tug(int tx, int ty, int steps, int holdMs) {
    POINT start;
    if (!GetCursorPos(out start)) return;
    int sx = start.X, sy = start.Y;
    int prevX = sx, prevY = sy;

    // Smooth gentle pull away from drawing canvas (ZERO mouse button press, releases immediately if user pulls back!)
    for (int i = 1; i <= steps; i++) {
      POINT cur;
      GetCursorPos(out cur);
      if (Math.Abs(cur.X - prevX) > 48 || Math.Abs(cur.Y - prevY) > 48) {
        return; // User resisted -> yield control instantly!
      }
      double t = (double)i / steps;
      double ease = 1.0 - Math.Pow(1.0 - t, 3.0);
      int nx = (int)Math.Round(sx + (tx - sx) * ease);
      int ny = (int)Math.Round(sy + (ty - sy) * ease);
      SetCursorPos(nx, ny);
      prevX = nx; prevY = ny;
      Thread.Sleep(24);
    }

    // Gentle pause holding mouse still so user notices the rest cue
    int elapsed = 0;
    while (elapsed < holdMs) {
      POINT cur;
      GetCursorPos(out cur);
      if (Math.Abs(cur.X - prevX) > 42 || Math.Abs(cur.Y - prevY) > 42) {
        return; // Instant yield
      }
      SetCursorPos(prevX, prevY);
      Thread.Sleep(35);
      elapsed += 35;
    }
  }
}
"@

[PateeezHandTug]::Tug($ToX, $ToY, $Steps, $HoldMs)
