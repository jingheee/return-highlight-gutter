"""Python file with no `return` statements."""


def greet(name: str) -> str:
    message = f"hello {name}"
    print(message)


if __name__ == "__main__":
    greet("world")
