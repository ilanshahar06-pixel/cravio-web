import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrCode({ value, size = 120 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(value, { width: size * 2, margin: 1 }).then(setSrc).catch(() => setSrc(null));
  }, [value, size]);
  if (!src) return <div style={{ width: size, height: size }} className="rounded-xl bg-muted" />;
  return <img alt="QR" src={src} width={size} height={size} className="rounded-xl border-2 border-foreground/70 bg-white p-1" />;
}
