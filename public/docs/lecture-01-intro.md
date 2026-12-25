# Lecture 01 — Introduction to Programming

## What is a Program?

A **program** is a precise sequence of instructions that a computer executes.
Programming is the craft of writing those instructions so that data is
transformed into useful results.

## From Source to Execution

1. Write source code in `hello.c`.
2. Compile with `gcc hello.c -o hello`.
3. Run the executable: `./hello`.

```c
#include <stdio.h>

int main(void) {
    printf("Hello, UniSphere!\n");
    return 0;
}
```

## Key Concepts

- **Compiler:** translates C source into machine code.
- **Variable:** named storage with a type, e.g. `int age = 18;`
- **Statement:** a complete instruction ending with `;`.
- **Function:** a reusable block of code; `main` is the entry point.

## Exercise

Install GCC and VS Code (or use an online compiler). Compile and run the
program above, then modify it to print your name and roll number.
