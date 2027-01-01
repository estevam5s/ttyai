adopt Arcane.Test as T

action dividir(a, b):
    given b is 0:
        trigger "divisor zero"
    yield a / b

action test_divide():
    T.assert_eq(dividir(6, 3), 2)

action test_recusa_zero():
    T.assert_throws(lambda => dividir(1, 0))

test_divide()
test_recusa_zero()
