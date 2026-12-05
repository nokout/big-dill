"""Read pytest-bdd's per-function metadata across its releases.

pytest-bdd has no public API for either. Before 9.0 it set attributes on the
function; from 9.0 it keeps them in weak registries.
"""
from __future__ import annotations

from importlib import import_module

# import_module, because `from pytest_bdd import scenario` gives the decorator
# function of that name rather than the module.
_scenario_registry = getattr(import_module("pytest_bdd.scenario"), "scenario_wrapper_template_registry", None)
_step_registry = getattr(import_module("pytest_bdd.steps"), "step_function_context_registry", None)


def _lookup(obj, attribute: str, registry):
    value = getattr(obj, attribute, None)
    if value is not None or registry is None:
        return value
    try:
        return registry.get(obj)
    except TypeError:  # not weak-referenceable, so never registered
        return None


def scenario_for(obj):
    """The ScenarioTemplate behind a pytest-bdd test function, or None."""
    return _lookup(obj, "__scenario__", _scenario_registry)


def step_context_for(func):
    """The StepFunctionContext behind a step fixture function, or None."""
    return _lookup(func, "_pytest_bdd_step_context", _step_registry)
