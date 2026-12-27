/* resaltado.js — Resaltado de sintaxis sencillo para Ruby, C++, SQL y comandos de shell.
 *
 * Resaltado.html(codigo, lenguaje, opciones) devuelve HTML seguro (todo escapado).
 * El hueco ____ se pinta como hueco, o con el texto de opciones.relleno,
 * o se sustituye por opciones.huecoHtml (por ejemplo, un <input>).
 */
const Resaltado = (() => {
  const HUECO = '____';

  const escapar = s => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const CLAVES = {
    ruby: new Set(['def', 'end', 'class', 'module', 'if', 'elsif', 'else', 'unless', 'case', 'when',
      'while', 'until', 'for', 'in', 'do', 'return', 'yield', 'self', 'nil', 'true', 'false', 'and',
      'or', 'not', 'begin', 'rescue', 'ensure', 'raise', 'then', 'super', 'loop', 'break', 'next',
      'puts', 'print', 'p', 'require', 'require_relative', 'attr_reader', 'attr_writer',
      'attr_accessor', 'include', 'extend', 'prepend', 'private', 'protected', 'public', 'lambda',
      'proc', 'new', 'context', 'describe', 'it', 'expect', 'before', 'task', 'desc', 'sh']),
    cpp: new Set(['class', 'struct', 'public', 'private', 'protected', 'virtual', 'override', 'final',
      'const', 'constexpr', 'static', 'friend', 'template', 'typename', 'return', 'if', 'else', 'for',
      'while', 'do', 'new', 'delete', 'nullptr', 'this', 'using', 'namespace', 'auto', 'operator',
      'default', 'try', 'catch', 'throw', 'true', 'false', 'explicit', 'inline', 'void']),
    shell: new Set(['git', 'rake', 'ruby', 'rspec', 'gem', 'bundle', 'rbenv', 'cd']),
    // En SQL no importan las mayúsculas: se compara la palabra en minúsculas
    sql: new Set(['select', 'distinct', 'all', 'any', 'some', 'from', 'where', 'and', 'or', 'not', 'in', 'exists',
      'unique', 'between', 'like', 'escape', 'is', 'null', 'as', 'on', 'using', 'join', 'natural', 'inner', 'left',
      'right', 'full', 'outer', 'cross', 'group', 'order', 'by', 'having', 'asc', 'desc', 'union', 'intersect',
      'except', 'case', 'when', 'then', 'else', 'end', 'insert', 'into', 'values', 'update', 'set', 'delete',
      'create', 'alter', 'drop', 'table', 'view', 'index', 'synonym', 'for', 'sequence', 'assertion', 'column',
      'add', 'modify', 'rename', 'to', 'constraint', 'primary', 'foreign', 'key', 'references', 'cascade',
      'restrict', 'action', 'no', 'check', 'default', 'with', 'option', 'grant', 'revoke', 'public', 'role',
      'commit', 'rollback', 'savepoint', 'trigger', 'before', 'after', 'instead', 'of', 'referencing', 'old',
      'new', 'row', 'each', 'statement', 'signal', 'sqlstate'])
  };
  const TIPOS_SQL = new Set(['integer', 'decimal', 'char', 'varchar', 'date']);
  const TIPOS_CPP = new Set(['int', 'double', 'float', 'char', 'bool', 'long', 'short', 'unsigned',
    'size_t', 'std', 'string', 'vector', 'map', 'set', 'unordered_map', 'unique_ptr', 'shared_ptr',
    'make_unique', 'make_shared', 'cout', 'endl', 'cin']);

  const REGLAS = {
    ruby: [
      ['hueco', /^_{4}/],
      ['comentario', /^#(?!\{)[^\n]*/],
      ['cadena', /^("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/],
      ['regex', /^\/(?![\s/])(?:\\.|[^/\\\n])+\/[a-z]*/],
      ['op', /^::/],
      ['simbolo', /^:(?!_{4})[a-zA-Z_](?:(?!_{4})\w)*[?!=]?/],   // :____ deja el hueco
      ['numero', /^(0[xX][0-9a-fA-F]+(_[0-9a-fA-F]+)*|0[bB][01]+(_[01]+)*|\d+(_\d+)*(\.\d+)?)/],   // 1_000 sí; 1____10 no (es un hueco)
      ['variable', /^(@@|@|\$)(?!_{4})[a-zA-Z_](?:(?!_{4})\w)*/],
      ['palabra', /^(?!_{4})[a-zA-Z_](?:(?!_{4})\w)*[?!]?/],   // Pila____ deja el hueco
      ['espacio', /^\s+/],
      ['otro', /^./]
    ],
    cpp: [
      ['hueco', /^_{4}/],
      ['comentario', /^(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/],
      ['directiva', /^#\s*\w+[^\n]*/],
      ['cadena', /^("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])')/],
      ['op', /^::/],
      ['numero', /^\d[\d']*(\.\d+)?[fFuUlL]*/],
      ['palabra', /^~?(?!_{4})[a-zA-Z_](?:(?!_{4})\w)*/],
      ['espacio', /^\s+/],
      ['otro', /^./]
    ],
    sql: [
      ['hueco', /^_{4}/],
      ['comentario', /^--[^\n]*/],
      ['cadena', /^'(?:''|[^'])*'/],
      ['numero', /^\d+(\.\d+)?/],
      ['palabra', /^(?!_{4})[a-zA-Z_](?:(?!_{4})\w)*/],
      ['espacio', /^\s+/],
      ['otro', /^./]
    ],
    shell: [
      ['hueco', /^_{4}/],
      ['comentario', /^#[^\n]*/],
      ['cadena', /^("(?:\\.|[^"\\])*"|'[^']*')/],
      ['opcion', /^--?[a-zA-Z][\w-]*/],
      ['palabra', /^[a-zA-Z_][\w.-]*/],
      ['espacio', /^\s+/],
      ['otro', /^./]
    ]
  };

  function cadenaRuby(t) {
    if (!t.startsWith('"')) return `<span class="tk-cadena">${escapar(t)}</span>`;
    return t.split(/(#\{[^}]*\})/).map(parte => parte.startsWith('#{')
      ? `<span class="tk-interp">${escapar(parte)}</span>`
      : `<span class="tk-cadena">${escapar(parte)}</span>`).join('');
  }

  /* Adivina el lenguaje de un fragmento cuando la pregunta no lo dice. */
  function detectar(codigo, curso) {
    if (curso === 'sql') return 'sql';
    if (/^\s*git\s/.test(codigo)) return 'shell';
    return curso === 'cpp' ? 'cpp' : 'ruby';
  }

  function html(codigo, lenguaje = 'ruby', { relleno = null, huecoHtml = null } = {}) {
    const reglas = REGLAS[lenguaje] || REGLAS.ruby;
    const claves = CLAVES[lenguaje] || CLAVES.ruby;
    let salida = '';
    let resto = String(codigo);
    let anterior = '';
    while (resto.length) {
      for (const [tipo, re] of reglas) {
        const m = resto.match(re);
        if (!m) continue;
        // Una "/" solo abre una expresión regular si no va detrás de un valor
        if (tipo === 'regex' && /[\w)\]]\s*$/.test(anterior)) continue;
        const t = m[0];
        if (tipo === 'hueco') {
          if (huecoHtml) salida += huecoHtml;
          else if (relleno !== null) salida += `<span class="hueco hueco--relleno">${escapar(relleno)}</span>`;
          else salida += '<span class="hueco" aria-label="hueco"></span>';
        } else if (tipo === 'cadena') {
          salida += lenguaje === 'ruby' ? cadenaRuby(t) : `<span class="tk-cadena">${escapar(t)}</span>`;
        } else if (tipo === 'palabra') {
          if (claves.has(lenguaje === 'sql' ? t.toLowerCase() : t)) salida += `<span class="tk-clave">${escapar(t)}</span>`;
          else if (lenguaje === 'cpp' && TIPOS_CPP.has(t)) salida += `<span class="tk-tipo">${escapar(t)}</span>`;
          else if (lenguaje === 'sql' && TIPOS_SQL.has(t.toLowerCase())) salida += `<span class="tk-tipo">${escapar(t)}</span>`;
          else if (lenguaje !== 'sql' && /^[A-Z]/.test(t)) salida += `<span class="tk-tipo">${escapar(t)}</span>`;
          else if (/^\s*\(/.test(resto.slice(t.length))) salida += `<span class="tk-funcion">${escapar(t)}</span>`;
          else salida += escapar(t);
        } else if (tipo === 'espacio' || tipo === 'otro') {
          salida += escapar(t);
        } else {
          salida += `<span class="tk-${tipo}">${escapar(t)}</span>`;
        }
        if (tipo !== 'espacio') anterior += t;
        resto = resto.slice(t.length);
        break;
      }
    }
    return salida;
  }

  return { html, detectar, escapar, HUECO };
})();
