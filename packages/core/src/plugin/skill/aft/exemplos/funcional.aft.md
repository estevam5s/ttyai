xs := [3, 1, 2]
xs.append(9)
assert sorted(xs) is [1, 2, 3, 9]
assert sorted(["bb", "a"], chave := lambda t: len(t)) is ["a", "bb"]
assert xs[1:3] is [1, 2]
v := {"a": 1}
v["b"] := 2
delete v["a"]
assert v.keys() is ["b"] and len(v) is 1
assert {...v, "c": 3} is {"b": 2, "c": 3}
assert [...xs, 7][-1] is 7
