import qrcode from 'qrcode-generator';

/** SVG markup for a QR code, or null if the text is too long for one code. */
export function qrSvg(text) {
  try {
    const qr = qrcode(0, 'L');
    qr.addData(text, 'Byte');
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch {
    return null;
  }
}
