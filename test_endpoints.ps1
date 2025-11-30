Write-Host "===== TEST: GET / ====="
Invoke-WebRequest -Method GET -Uri "http://localhost:3000/" | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== TEST: GET /shoppingList/list ====="
Invoke-WebRequest -Method GET -Uri "http://localhost:3000/shoppingList/list" | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== TEST: GET /shoppingList/get?id=6345f341ae23s33 ====="
Invoke-WebRequest -Method GET -Uri "http://localhost:3000/shoppingList/get?id=6345f341ae23s33" | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== TEST: POST /shoppingList/create ====="
Invoke-WebRequest -Method POST -Uri "http://localhost:3000/shoppingList/create" `
  -ContentType "application/json" `
  -Body '{"title":"Saturday groceries"}' `
  | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== TEST: POST /shoppingList/addItem ====="
Invoke-WebRequest -Method POST -Uri "http://localhost:3000/shoppingList/addItem" `
  -ContentType "application/json" `
  -Body '{"listId":"6345f341ae23s33","productName":"Apple","quantity":6,"unit":"pcs","notes":"red"}' `
  | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== TEST: POST /invitation/send ====="
Invoke-WebRequest -Method POST -Uri "http://localhost:3000/invitation/send" `
  -ContentType "application/json" `
  -Body '{"listId":"6345f341ae23s33","email":"pepa@domain.com","role":"editor","message":"Join my list"}' `
  | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== TEST: POST /invitation/accept ====="
Invoke-WebRequest -Method POST -Uri "http://localhost:3000/invitation/accept" `
  -ContentType "application/json" `
  -Body '{"token":"abc123"}' `
  | Select-Object -ExpandProperty Content
Write-Host "`n"

Write-Host "===== HOTOVO ====="
