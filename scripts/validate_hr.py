#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Независимая проверка HR-онтологии (как scripts/validate_abox.py в mining-proto):
TBox + ABox + SHACL через pyshacl; плюс негативный тест — кандидат со score 150 должен отклоняться.
"""
from pathlib import Path
from rdflib import Graph, Namespace, RDF, Literal
from pyshacl import validate

ROOT = Path(__file__).resolve().parent.parent
mc = Namespace('https://cortex-work.example/hr#')
ab = Namespace('https://cortex-work.example/hr/abox#')

def main():
    g = Graph()
    g.parse(ROOT / 'ontology/hr.ttl', format='turtle')
    g.parse(ROOT / 'ontology/hr-abox.ttl', format='turtle')
    sh = Graph()
    sh.parse(ROOT / 'ontology/hr-shapes.ttl', format='turtle')
    ok, _, _ = validate(g, shacl_graph=sh, inference='rdfs', abort_on_first=False)
    # негативный тест
    g2 = Graph(); g2.parse(ROOT / 'ontology/hr.ttl', format='turtle')
    for t in [
        (ab.bad, RDF.type, mc.candidate),
        (ab.bad, mc.name, Literal('Плохой кандидат')),
        (ab.bad, mc.stage, Literal('отклик')),
        (ab.bad, mc.score, Literal(150)),
        (ab.bad, mc.source, Literal('hh')),
        (ab.bad, mc.risk, Literal('низкий')),
    ]:
        g2.add(t)
    ok2, _, _ = validate(g2, shacl_graph=sh, inference='rdfs', abort_on_first=False)
    print('ABox: %d триплетов | positive: %s | negative rejected: %s' % (len(g), bool(ok), not bool(ok2)))
    assert ok, 'ABox не проходит SHACL'
    assert not ok2, 'негативный тест не отклонён'
    print('PASS')

if __name__ == '__main__':
    main()
