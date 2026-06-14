// Sample Go file covering return-statement edge cases.
//
// The line numbers in expected.json (0-based) describe every syntactic
// `return_statement` that should be highlighted by the extension.
package fixtures

func Plain(x int) int {
	return x + 1
}

func Valueless() {
	return
}

func Nested() int {
	inner := func() int {
		return 2
	}
	return inner() + 1
}

func NoReturn(x int) {
	if x > 0 {
		println("pos")
	} else if x == 0 {
		println("zero")
	} else {
		println("neg")
	}
}
