# Lecture 04 — Linked Lists

A linked list stores elements in **nodes**; each node contains data and a
pointer to the next node. Unlike arrays, nodes need not be contiguous in
memory and insertion/deletion at known positions is O(1).

## Singly Linked List

```c
typedef struct Node {
    int data;
    struct Node *next;
} Node;
```

### Core Operations

- `insert_head(list, value)` — O(1)
- `insert_tail(list, value)` — O(n) without a tail pointer
- `delete_value(list, value)` — O(n)
- `search(list, value)` — O(n)
- `reverse(list)` — O(n), iterative with three pointers

## Complexity Summary

| Operation   | Array | Linked List |
| ----------- | ----- | ----------- |
| Access i    | O(1)  | O(n)        |
| Insert head | O(n)  | O(1)        |
| Delete head | O(n)  | O(1)        |
| Search      | O(n)  | O(n)        |

## Practice

Implement a doubly linked list supporting forward and backward traversal,
then write a function to detect a cycle using Floyd's algorithm.
