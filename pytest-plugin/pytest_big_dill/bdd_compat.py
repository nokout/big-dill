"""Read pytest-bdd's per-function metadata.

pytest-bdd has no public API for it: it is kept in weak registries.
"""
from __future__ import annotations

from importlib import import_module

# import_module, because `from pytest_bdd import scenario` gives the decorator
# function of that name rather than the module.
_scenario_registry = import_module("pytest_bdd.scenario").scenario_wrapper_template_registry
_step_registry = import_module("pytest_bdd.steps").step_function_context_registry


def _lookup(obj, registry):
    try:
        return registry.get(obj)
    except TypeError:  # not weak-referenceable, so never registered
        return None


def scenario_for(obj):
    """The ScenarioTemplate behind a pytest-bdd test function, or None."""
    return _lookup(obj, _scenario_registry)


def step_context_for(func):
    """The StepFunctionContext behind a step fixture function, or None."""
    return _lookup(func, _step_registry)
