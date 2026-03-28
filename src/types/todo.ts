export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  // Challenge B: blockchain chain fields
  hash: string;
  previousHash: string;
}
