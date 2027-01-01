adopt Python.math as pm
adopt Python.json as json
assert pm.gcd(12, 18) is 6
assert json.loads("{\"a\": [1, 2]}")["a"][1] is 2
