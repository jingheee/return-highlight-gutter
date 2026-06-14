"""Sample Python file covering return-statement edge cases.

The line numbers in expected.json (0-based) describe every syntactic
`return_statement` that should be highlighted by the extension.
"""


def plain(value):
    return value + 1


def valueless():
    return


def nested():
    def inner():
        return 1

    return inner() + 1


def generator():
    yield 1
    yield 2
    return "done"


def no_return(x):
    if x > 0:
        print(x)
    elif x == 0:
        print("zero")
    else:
        print("negative")
