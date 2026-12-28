import { describe, expect, it } from 'vitest';

import { hasUnsafeHtml } from './news-content.util.js';

describe('Validación de contenido enriquecido de noticias', () => {
  it('acepta HTML enriquecido habitual', () => {
    expect(
      hasUnsafeHtml(
        '<h2>Horario</h2><p>Texto <strong>importante</strong> y <a href="https://example.test">enlace</a>.</p><ul><li>Uno</li></ul>',
      ),
    ).toBe(false);
  });

  it('rechaza etiquetas de script, estilo o marcos', () => {
    expect(hasUnsafeHtml('<p>Hola</p><script>alert(1)</script>')).toBe(true);
    expect(hasUnsafeHtml('<style>body{display:none}</style>')).toBe(true);
    expect(hasUnsafeHtml('<iframe src="https://example.test"></iframe>')).toBe(true);
  });

  it('rechaza atributos de evento', () => {
    expect(hasUnsafeHtml('<img src="x" onerror="alert(1)">')).toBe(true);
    expect(hasUnsafeHtml('<p onclick="alert(1)">Hola</p>')).toBe(true);
  });

  it('rechaza enlaces con javascript o vbscript', () => {
    expect(hasUnsafeHtml('<a href="javascript:alert(1)">Enlace</a>')).toBe(true);
    expect(hasUnsafeHtml('<a href="VBScript:msgbox(1)">Enlace</a>')).toBe(true);
  });

  it('rechaza datos HTML incrustados', () => {
    expect(hasUnsafeHtml('<a href="data:text/html;base64,PHNjcmlwdD4=">Enlace</a>')).toBe(true);
  });
});
