// Sample Java file covering return-statement edge cases.
//
// The line numbers in expected.json (0-based) describe every syntactic
// `return_statement` that should be highlighted by the extension.
package fixtures;

public class Returns {
    public int plain(int x) {
        return x + 1;
    }

    public void valueless() {
        return;
    }

    public int nested() {
        Runnable r = new Runnable() {
            @Override
            public void run() {
                return; // inside anonymous class - still a return_statement
            }
        };
        r.run();
        return 42;
    }

    public int withTryFinally() {
        try {
            return 1;
        } finally {
            return 2; // finally return overrides the try return
        }
    }

    public int noReturn(int x) {
        if (x > 0) {
            System.out.println("pos");
        } else {
            System.out.println("neg");
        }
    }

    interface Greeter {
        default void greet(String name) {
            System.out.println("hello " + name);
        }
    }

    static {
        // static initializer block, no return
        System.out.println("init");
    }
}
