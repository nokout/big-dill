"""pytest-bdd 9 moved its metadata from function attributes to weak registries."""
from weakref import WeakKeyDictionary

from pytest_big_dill import bdd_compat


def _function():
    def func():
        pass

    return func


def test_reads_attributes_set_before_pytest_bdd_9():
    func = _function()
    func.__scenario__ = "scenario"
    func._pytest_bdd_step_context = "context"
    assert bdd_compat.scenario_for(func) == "scenario"
    assert bdd_compat.step_context_for(func) == "context"


def test_reads_the_pytest_bdd_9_registries(monkeypatch):
    func = _function()
    monkeypatch.setattr(bdd_compat, "_scenario_registry", WeakKeyDictionary({func: "scenario"}))
    monkeypatch.setattr(bdd_compat, "_step_registry", WeakKeyDictionary({func: "context"}))
    assert bdd_compat.scenario_for(func) == "scenario"
    assert bdd_compat.step_context_for(func) == "context"


def test_unrelated_objects_have_no_metadata():
    for obj in (_function(), None, 42):
        assert bdd_compat.scenario_for(obj) is None
        assert bdd_compat.step_context_for(obj) is None
