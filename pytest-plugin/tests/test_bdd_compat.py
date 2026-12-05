"""pytest-bdd keeps scenario and step metadata in weak registries."""
import re
from importlib.metadata import requires

from pytest_big_dill import bdd_compat


def test_requires_pytest_and_pytest_bdd_9_or_later():
    declared = {re.sub(r"\s", "", r) for r in requires("pytest-big-dill") if "extra" not in r}
    assert {"pytest>=9", "pytest-bdd>=9"} <= declared


def test_reads_the_registries(monkeypatch):
    def func():
        pass

    monkeypatch.setitem(bdd_compat._scenario_registry, func, "scenario")
    monkeypatch.setitem(bdd_compat._step_registry, func, "context")
    assert bdd_compat.scenario_for(func) == "scenario"
    assert bdd_compat.step_context_for(func) == "context"


def test_ignores_the_attributes_used_before_pytest_bdd_9():
    def func():
        pass

    func.__scenario__ = "scenario"
    func._pytest_bdd_step_context = "context"
    assert bdd_compat.scenario_for(func) is None
    assert bdd_compat.step_context_for(func) is None


def test_unrelated_objects_have_no_metadata():
    for obj in (None, 42):
        assert bdd_compat.scenario_for(obj) is None
        assert bdd_compat.step_context_for(obj) is None
