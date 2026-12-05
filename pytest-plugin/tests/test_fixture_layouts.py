"""Step discovery must read both of pytest's private fixture registry layouts."""
from types import SimpleNamespace

import pytest

from pytest_big_dill import step_registry
from pytest_big_dill.step_registry import collect_step_definitions


@pytest.fixture(autouse=True)
def _fake_step_contexts(monkeypatch):
    monkeypatch.setattr(step_registry, "step_context_for", lambda func: getattr(func, "context", None))


def _step(pattern):
    def func():
        pass

    func.context = SimpleNamespace(
        type="given", parser=SimpleNamespace(name=pattern), step_func=func
    )
    return SimpleNamespace(func=func)


def _patterns(fixture_manager):
    session = SimpleNamespace(_fixturemanager=fixture_manager)
    return sorted(d["pattern"] for d in collect_step_definitions(session))


def test_reads_the_layout_before_pytest_9_2():
    fm = SimpleNamespace(_arg2fixturedefs={"a": [_step("one")], "b": [_step("two")]})
    assert _patterns(fm) == ["one", "two"]


def test_reads_the_layout_from_pytest_9_2():
    fm = SimpleNamespace(
        _arg2node2fixturedefs={"a": {"node": [_step("one")]}},
        _arg2nodeid2fixturedefs={"b": {"tests/x.py": [_step("two")]}},
    )
    assert _patterns(fm) == ["one", "two"]
