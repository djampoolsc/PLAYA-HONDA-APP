import { describe, expect, test } from 'vitest';

import { parseVisitorMessage } from './visitorMessage';

const WHATSAPP_MESSAGE = `*COORDINACIONES LORENA REYNA*
*INQUILINOS | INVITADOS*

*Código Propiedad:* 213
*Propietario:* REYNA BARANDIARAN, LORENA JESUS Y OTROS
*Propiedad:* Mz.G4 Lote7
*Partida:* 21092231

✅ *ESTADO: AUTORIZADO POR LA ADMINISTRACIÓN*

📅 *Ingreso:* martes 29/12/2026
📅 *Salida:* lunes 04/01/2027

👤 *Responsable del grupo*
• Dr. Fernando Lioo Zapata, DNI 41219648

🚗 *Vehículos:* placas no informadas, anotar en garita

👥 *Invitados (10)*
1. Fernando Lioo Zapata, DNI 41219648
2. Roxana Balladares Lara, DNI 40609727
3. Maria Natividad Lara Barrera, DNI 06133035
4. Wilfredo Faustino Balladares Saavedra, DNI 43321764
5. Carlos Balladares Lara, Pasaporte PAT 550397
6. Laura Morillo Santaolalla, Pasaporte PAG 903386
7. Jesús Balladares Morillo, Pasaporte PAT 657336
8. Alejandro Balladares Morillo, Pasaporte PAT 657337
9. Fernando Lioo Balladares, DNI 77262229
10. Valentina Lioo Balladares, DNI 90589577

📝 *Garita:* verificar los nombres con DNI o pasaporte y anotar las placas.
🐾 Prohibido el ingreso de mascotas.
🚪 Ingreso solo por Garita 1.`;

describe('parseVisitorMessage', () => {
  test('separa el mensaje completo de WhatsApp', () => {
    const result = parseVisitorMessage(WHATSAPP_MESSAGE);

    expect(result.guests).toHaveLength(10);
    expect(result.visitDate).toBe('2026-12-29');
    expect(result.exitDate).toBe('2027-01-04');
    expect(result.vehicles).toBe('placas no informadas, anotar en garita');
    expect(result.responsible).toMatchObject({
      fullName: 'Dr. Fernando Lioo Zapata',
      document: '41219648',
      documentType: 'DNI',
    });

    expect(result.guests[0]).toMatchObject({ document: '41219648', documentType: 'DNI' });
    expect(result.guests[1]).toMatchObject({
      fullName: 'Roxana Balladares Lara',
      document: '40609727',
    });
    expect(result.guests[2]).toMatchObject({ fullName: 'Maria Natividad Lara Barrera', document: '06133035' });
    expect(result.guests[4]).toMatchObject({
      fullName: 'Carlos Balladares Lara',
      document: 'PAT 550397',
      documentType: 'PASAPORTE',
    });
    expect(result.guests[9]).toMatchObject({ fullName: 'Valentina Lioo Balladares', document: '90589577' });
  });

  test('acepta una lista simple con una persona por línea', () => {
    const result = parseVisitorMessage(
      [
        'Juan Pérez López, DNI 41258736',
        'Ana Torres 09876543',
        'Luis Gómez, Pasaporte AB 123456',
        'Juan Pérez López, DNI 41258736',
      ].join('\n'),
    );

    expect(result.guests).toHaveLength(3);
    expect(result.guests[0]).toMatchObject({ fullName: 'Juan Pérez López', document: '41258736', documentType: 'DNI' });
    expect(result.guests[1]).toMatchObject({ fullName: 'Ana Torres', document: '09876543', documentType: 'DNI' });
    expect(result.guests[2]).toMatchObject({
      fullName: 'Luis Gómez',
      document: 'AB 123456',
      documentType: 'PASAPORTE',
    });
    expect(result.visitDate).toBeNull();
  });

  test('devuelve una lista vacía si no hay invitados', () => {
    const result = parseVisitorMessage('Solo texto sin personas.');
    expect(result.guests).toHaveLength(0);
    expect(result.responsible).toBeNull();
  });
});
