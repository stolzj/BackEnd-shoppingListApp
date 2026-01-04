## Install
`npm install`

## Run the application
`npm start`

## Run tests
`npm test`

### Expected npm test results
```
  shoppingList/create (POST /shoppingList/create)
    √ happy day: creates list owned by caller (29 ms)
    √ alternative: invalid dtoIn (missing title) -> 400 invalidDtoIn (13 ms)
  shoppingList/get (GET /shoppingList/get)
    √ happy day: member can read shopping list detail (9 ms)
    √ alternative: invalid dtoIn (missing id) -> 400 invalidDtoIn (3 ms)
    √ alternative: invalid id -> 400 common/invalidId (3 ms)
    √ alternative: not member -> 403 common/forbidden (7 ms)
    √ alternative: not found -> 404 common/notFound (4 ms)
  shoppingList/list (GET /shoppingList/list)
    √ happy day: lists owned + shared lists for user, with paging info (10 ms)
    √ alternative: invalid dtoIn (pageSize 0) -> 400 invalidDtoIn (4 ms)
    √ happy day: onlyOwned=true returns only owned lists (6 ms)
  shoppingList/update (POST /shoppingList/update)
    √ happy day: owner updates title (6 ms)
    √ alternative: member (not owner) cannot update -> 403 update/forbidden (4 ms)
    √ alternative: invalid dtoIn (no fields) -> 400 invalidDtoIn (4 ms)
  shoppingList/delete (POST /shoppingList/delete)
    √ happy day: owner deletes list (5 ms)
    √ alternative: invalid id -> 400 common/invalidId (3 ms)
    √ alternative: member (not owner) cannot delete -> 403 delete/forbidden (4 ms)

Test Suites: 1 passed, 1 total
Tests:       16 passed, 16 total
Snapshots:   0 total
Time:        1.281 s, estimated 2 s
Ran all test suites.
```