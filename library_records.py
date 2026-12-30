"""Prelink calendar and the operator layout produced after its math headers."""
from pathlib import Path

CALENDAR = Path(__file__).resolve().with_name('calendar.c')
ROOT = CALENDAR.parents[4]
REGEXP = {name: ROOT / 'modules/javascript' / (name + '.c') for name in ('regexp', 'regexp-pattern')}
GROUPS = {
    'calendar': ({'calendar.ts': (
        f'import {{ java_epoch }} from "{CALENDAR}"; java_epoch(2024,2,29);'
        'new RegExp("a").test("abc");'
        'function sum(a:number[]) {let n=0;for(const x of a)n+=x;return n} '
        'function plus(a:any,b:any){return a+b} console.log(plus("3",4)&7); console.log(sum([1,2]));')},
        {'jvm-calendar': CALENDAR, **{'jvm-' + name: ROOT / 'modules/javascript' / (name + '.c')
                                      for name in ('operands', 'operators', 'string-number')}}, tuple(REGEXP.values())),
    'regexp': ({'regexp.ts': 'new RegExp("a").test("abc");'}, REGEXP),
}
