record Item:
    nome: String
    preco: Float

action total(itens: Cluster) -> Float:
    yield itens >> morph i: i.preco >> distill soma, p: soma + p 0.0

itens := [Item("Café", 6.5), Item("Pão", 4.0)]
given len(itens) is 0:
    out "carrinho vazio"
otherwise:
    out $"{len(itens)} itens, total {total(itens):.2f}"

assert total(itens) is 10.5
