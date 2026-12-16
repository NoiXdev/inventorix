import QRCode from 'qrcode';

/** The QR modules for `data`, row by row; the same encoding the printed labels use. */
export function qrMatrix(data: string): boolean[][] {
    const qr = QRCode.create(data, { errorCorrectionLevel: 'M' });
    const size = qr.modules.size;
    const matrix: boolean[][] = [];
    for (let y = 0; y < size; y++) {
        const row: boolean[] = [];
        for (let x = 0; x < size; x++) {
            row.push(qr.modules.get(x, y) === 1);
        }
        matrix.push(row);
    }
    return matrix;
}

export async function generateQrMatrix(data: string): Promise<boolean[][]> {
    return qrMatrix(data);
}
