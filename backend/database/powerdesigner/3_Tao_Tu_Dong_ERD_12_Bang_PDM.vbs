' =============================================================================
' SCRIPT TỰ ĐỘNG VẼ SƠ ĐỒ CSDL ERD (12 BẢNG MYSQL) TRONG POWERDESIGNER (PDM)
' Dự án: Website Bán Điện Thoại - Thế Giới Di Động (Database: phone_store_db)
' Cách chạy trong PowerDesigner:
'   1. Mở phần mềm PowerDesigner
'   2. Nhấn tổ hợp phím Ctrl + Shift + X (Tools -> Execute Commands -> Edit/Run Script...)
'   3. Bấm Open (Ctrl+O) chọn file .vbs này (hoặc Copy & Paste toàn bộ nội dung vào)
'   4. Bấm nút Run (F5) -> PowerDesigner sẽ TỰ ĐỘNG VẼ toàn bộ 12 Bảng & Khóa ngoại!
'   5. Để chuyển sang sơ đồ mức Quan niệm (CDM): Vào Tools -> Generate Conceptual Data Model...
' =============================================================================

Option Explicit

Dim mdl
On Error Resume Next
Set mdl = CreateModel(PdPDM.cls_Model, "|DBMS=MySQL 5.0|Diagram=PhysicalDiagram")
If mdl Is Nothing Then
   Set mdl = CreateModel(PdPDM.cls_Model)
End If
On Error GoTo 0

mdl.Name = "Website_Ban_Dien_Thoai_PDM"
mdl.Code = "phone_store_db"

Dim diag
Set diag = mdl.PhysicalDiagrams.Item(0)
diag.Name = "ERD_12_Bang_PhoneStore"
diag.Code = "ERD_12_Bang_PhoneStore"

Function AddTable(model, pdDiag, tName, tCode)
   Dim tbl
   Set tbl = model.Tables.CreateNew()
   tbl.Name = tName
   tbl.Code = tCode
   pdDiag.AttachObject tbl
   Set AddTable = tbl
End Function

Sub AddCol(tbl, cName, cCode, cType, isPK, isMand)
   Dim col
   Set col = tbl.Columns.CreateNew()
   col.Name = cName
   col.Code = cCode
   col.DataType = cType
   col.Mandatory = isMand
   If isPK Then
      col.Primary = True
   End If
End Sub

Sub AddFKRef(model, pdDiag, refName, refCode, parentTbl, childTbl, fkColCode)
   On Error Resume Next
   Dim ref
   Set ref = model.References.CreateNew()
   ref.Name = refName
   ref.Code = refCode
   Set ref.ParentTable = parentTbl
   Set ref.ChildTable = childTbl
   Dim rjoin
   If ref.Joins.Count > 0 Then
      Set rjoin = ref.Joins.Item(0)
   Else
      Set rjoin = ref.Joins.CreateNew()
   End If
   Dim cCol
   For Each cCol In childTbl.Columns
      If cCol.Code = fkColCode Then
         Set rjoin.ChildTableColumn = cCol
         Exit For
      End If
   Next
   pdDiag.AttachLinkObject ref
   On Error GoTo 0
End Sub

' 1. Bảng users
Dim tUsers
Set tUsers = AddTable(mdl, diag, "users", "users")
AddCol tUsers, "id", "id", "int", True, True
AddCol tUsers, "name", "name", "varchar(100)", False, True
AddCol tUsers, "email", "email", "varchar(100)", False, True
AddCol tUsers, "phone", "phone", "varchar(20)", False, False
AddCol tUsers, "password", "password", "varchar(255)", False, True
AddCol tUsers, "role", "role", "enum('user','admin')", False, True
AddCol tUsers, "avatar", "avatar", "varchar(500)", False, False
AddCol tUsers, "gender", "gender", "enum('male','female','other')", False, False
AddCol tUsers, "birthday", "birthday", "date", False, False
AddCol tUsers, "address", "address", "text", False, False
AddCol tUsers, "is_survey_completed", "is_survey_completed", "tinyint(1)", False, True
AddCol tUsers, "created_at", "created_at", "datetime", False, True
AddCol tUsers, "updated_at", "updated_at", "datetime", False, True

' 2. Bảng products
Dim tProducts
Set tProducts = AddTable(mdl, diag, "products", "products")
AddCol tProducts, "id", "id", "int", True, True
AddCol tProducts, "name", "name", "varchar(255)", False, True
AddCol tProducts, "brand", "brand", "varchar(50)", False, True
AddCol tProducts, "price", "price", "bigint", False, True
AddCol tProducts, "old_price", "old_price", "bigint", False, False
AddCol tProducts, "discount", "discount", "int", False, False
AddCol tProducts, "image", "image", "varchar(500)", False, False
AddCol tProducts, "category", "category", "varchar(50)", False, False
AddCol tProducts, "ram", "ram", "int", False, False
AddCol tProducts, "storage", "storage", "int", False, False
AddCol tProducts, "rating", "rating", "decimal(3,2)", False, False
AddCol tProducts, "hot", "hot", "tinyint(1)", False, False
AddCol tProducts, "best_selling", "best_selling", "tinyint(1)", False, False
AddCol tProducts, "view_count", "view_count", "int", False, False
AddCol tProducts, "specs", "specs", "json", False, False
AddCol tProducts, "description", "description", "text", False, False
AddCol tProducts, "is_active", "is_active", "tinyint(1)", False, True
AddCol tProducts, "created_at", "created_at", "datetime", False, True
AddCol tProducts, "updated_at", "updated_at", "datetime", False, True

' 3. Bảng accessories
Dim tAcc
Set tAcc = AddTable(mdl, diag, "accessories", "accessories")
AddCol tAcc, "id", "id", "int", True, True
AddCol tAcc, "name", "name", "varchar(255)", False, True
AddCol tAcc, "type", "type", "varchar(50)", False, True
AddCol tAcc, "price", "price", "bigint", False, True
AddCol tAcc, "old_price", "old_price", "bigint", False, False
AddCol tAcc, "image", "image", "varchar(500)", False, False
AddCol tAcc, "description", "description", "text", False, False
AddCol tAcc, "rating", "rating", "decimal(3,2)", False, False
AddCol tAcc, "is_active", "is_active", "tinyint(1)", False, True
AddCol tAcc, "created_at", "created_at", "datetime", False, True
AddCol tAcc, "updated_at", "updated_at", "datetime", False, True

' 4. Bảng orders
Dim tOrders
Set tOrders = AddTable(mdl, diag, "orders", "orders")
AddCol tOrders, "id", "id", "int", True, True
AddCol tOrders, "order_code", "order_code", "varchar(30)", False, True
AddCol tOrders, "user_id", "user_id", "int", False, False
AddCol tOrders, "customer_name", "customer_name", "varchar(100)", False, True
AddCol tOrders, "customer_email", "customer_email", "varchar(100)", False, False
AddCol tOrders, "customer_phone", "customer_phone", "varchar(20)", False, True
AddCol tOrders, "shipping_address", "shipping_address", "text", False, True
AddCol tOrders, "payment_method", "payment_method", "enum('cod','banking','momo')", False, True
AddCol tOrders, "payment_status", "payment_status", "enum('unpaid','paid','refunded')", False, True
AddCol tOrders, "order_status", "order_status", "enum('pending','processing','shipping','completed','cancelled')", False, True
AddCol tOrders, "total_amount", "total_amount", "bigint", False, True
AddCol tOrders, "shipping_fee", "shipping_fee", "bigint", False, True
AddCol tOrders, "discount_amount", "discount_amount", "bigint", False, True
AddCol tOrders, "final_amount", "final_amount", "bigint", False, True
AddCol tOrders, "notes", "notes", "text", False, False
AddCol tOrders, "created_at", "created_at", "datetime", False, True
AddCol tOrders, "updated_at", "updated_at", "datetime", False, True

' 5. Bảng order_items
Dim tOrderItems
Set tOrderItems = AddTable(mdl, diag, "order_items", "order_items")
AddCol tOrderItems, "id", "id", "int", True, True
AddCol tOrderItems, "order_id", "order_id", "int", False, True
AddCol tOrderItems, "product_id", "product_id", "int", False, False
AddCol tOrderItems, "product_name", "product_name", "varchar(255)", False, True
AddCol tOrderItems, "product_image", "product_image", "varchar(500)", False, False
AddCol tOrderItems, "price", "price", "bigint", False, True
AddCol tOrderItems, "quantity", "quantity", "int", False, True
AddCol tOrderItems, "subtotal", "subtotal", "bigint", False, True
AddCol tOrderItems, "created_at", "created_at", "datetime", False, True

' 6. Bảng reviews
Dim tReviews
Set tReviews = AddTable(mdl, diag, "reviews", "reviews")
AddCol tReviews, "id", "id", "int", True, True
AddCol tReviews, "product_id", "product_id", "int", False, True
AddCol tReviews, "user_id", "user_id", "int", False, False
AddCol tReviews, "name", "name", "varchar(100)", False, True
AddCol tReviews, "email", "email", "varchar(100)", False, False
AddCol tReviews, "phone", "phone", "varchar(20)", False, False
AddCol tReviews, "rating", "rating", "tinyint", False, True
AddCol tReviews, "comment", "comment", "text", False, True
AddCol tReviews, "status", "status", "enum('pending','approved','rejected')", False, True
AddCol tReviews, "created_at", "created_at", "datetime", False, True
AddCol tReviews, "updated_at", "updated_at", "datetime", False, True

' 7. Bảng settings
Dim tSettings
Set tSettings = AddTable(mdl, diag, "settings", "settings")
AddCol tSettings, "id", "id", "int", True, True
AddCol tSettings, "setting_key", "setting_key", "varchar(100)", False, True
AddCol tSettings, "setting_value", "setting_value", "json", False, False
AddCol tSettings, "created_at", "created_at", "datetime", False, True
AddCol tSettings, "updated_at", "updated_at", "datetime", False, True

' 8. Bảng user_preferences
Dim tPref
Set tPref = AddTable(mdl, diag, "user_preferences", "user_preferences")
AddCol tPref, "id", "id", "int", True, True
AddCol tPref, "user_id", "user_id", "int", False, True
AddCol tPref, "favorite_brands", "favorite_brands", "json", False, False
AddCol tPref, "min_budget", "min_budget", "bigint", False, False
AddCol tPref, "max_budget", "max_budget", "bigint", False, False
AddCol tPref, "survey_data", "survey_data", "json", False, False
AddCol tPref, "onboarding_completed", "onboarding_completed", "tinyint(1)", False, False
AddCol tPref, "theme_mode", "theme_mode", "varchar(20)", False, False
AddCol tPref, "receive_promotions", "receive_promotions", "tinyint(1)", False, False
AddCol tPref, "created_at", "created_at", "datetime", False, True
AddCol tPref, "updated_at", "updated_at", "datetime", False, True

' 9. Bảng user_addresses
Dim tAddr
Set tAddr = AddTable(mdl, diag, "user_addresses", "user_addresses")
AddCol tAddr, "id", "id", "int", True, True
AddCol tAddr, "user_id", "user_id", "int", False, True
AddCol tAddr, "receiver_name", "receiver_name", "varchar(100)", False, True
AddCol tAddr, "receiver_phone", "receiver_phone", "varchar(20)", False, True
AddCol tAddr, "province", "province", "varchar(100)", False, True
AddCol tAddr, "district", "district", "varchar(100)", False, True
AddCol tAddr, "ward", "ward", "varchar(100)", False, True
AddCol tAddr, "street_address", "street_address", "varchar(255)", False, True
AddCol tAddr, "address_type", "address_type", "enum('home','office','other')", False, True
AddCol tAddr, "is_default", "is_default", "tinyint(1)", False, True
AddCol tAddr, "created_at", "created_at", "datetime", False, True
AddCol tAddr, "updated_at", "updated_at", "datetime", False, True

' 10. Bảng user_wishlists
Dim tWish
Set tWish = AddTable(mdl, diag, "user_wishlists", "user_wishlists")
AddCol tWish, "id", "id", "int", True, True
AddCol tWish, "user_id", "user_id", "int", False, True
AddCol tWish, "product_id", "product_id", "int", False, True
AddCol tWish, "created_at", "created_at", "datetime", False, True

' 11. Bảng user_browsing_history
Dim tHist
Set tHist = AddTable(mdl, diag, "user_browsing_history", "user_browsing_history")
AddCol tHist, "id", "id", "int", True, True
AddCol tHist, "user_id", "user_id", "int", False, True
AddCol tHist, "product_id", "product_id", "int", False, True
AddCol tHist, "view_count", "view_count", "int", False, True
AddCol tHist, "last_viewed_at", "last_viewed_at", "datetime", False, True

' 12. Bảng user_notifications
Dim tNotif
Set tNotif = AddTable(mdl, diag, "user_notifications", "user_notifications")
AddCol tNotif, "id", "id", "int", True, True
AddCol tNotif, "user_id", "user_id", "int", False, True
AddCol tNotif, "title", "title", "varchar(255)", False, True
AddCol tNotif, "content", "content", "text", False, True
AddCol tNotif, "type", "type", "enum('order','promo','system')", False, True
AddCol tNotif, "is_read", "is_read", "tinyint(1)", False, True
AddCol tNotif, "link", "link", "varchar(255)", False, False
AddCol tNotif, "created_at", "created_at", "datetime", False, True

' =============================================================================
' TẠO 12 LIÊN KẾT KHÓA NGOẠI (FOREIGN KEY REFERENCES)
' =============================================================================
AddFKRef mdl, diag, "FK_ORDERS_USERS", "FK_ORDERS_USERS", tUsers, tOrders, "user_id"
AddFKRef mdl, diag, "FK_ORDER_ITEMS_ORDERS", "FK_ORDER_ITEMS_ORDERS", tOrders, tOrderItems, "order_id"
AddFKRef mdl, diag, "FK_ORDER_ITEMS_PRODUCTS", "FK_ORDER_ITEMS_PRODUCTS", tProducts, tOrderItems, "product_id"
AddFKRef mdl, diag, "FK_REVIEWS_PRODUCTS", "FK_REVIEWS_PRODUCTS", tProducts, tReviews, "product_id"
AddFKRef mdl, diag, "FK_REVIEWS_USERS", "FK_REVIEWS_USERS", tUsers, tReviews, "user_id"
AddFKRef mdl, diag, "FK_USER_PREF_USERS", "FK_USER_PREF_USERS", tUsers, tPref, "user_id"
AddFKRef mdl, diag, "FK_USER_ADDR_USERS", "FK_USER_ADDR_USERS", tUsers, tAddr, "user_id"
AddFKRef mdl, diag, "FK_WISHLIST_USERS", "FK_WISHLIST_USERS", tUsers, tWish, "user_id"
AddFKRef mdl, diag, "FK_WISHLIST_PRODUCTS", "FK_WISHLIST_PRODUCTS", tProducts, tWish, "product_id"
AddFKRef mdl, diag, "FK_HISTORY_USERS", "FK_HISTORY_USERS", tUsers, tHist, "user_id"
AddFKRef mdl, diag, "FK_HISTORY_PRODUCTS", "FK_HISTORY_PRODUCTS", tProducts, tHist, "product_id"
AddFKRef mdl, diag, "FK_NOTIF_USERS", "FK_NOTIF_USERS", tUsers, tNotif, "user_id"

diag.AutoLayout()

MsgBox "Da tao xong So do ERD 12 Bang MySQL (PDM) trong PowerDesigner! Ban co the keo tha, chinh sua bang va nhan Ctrl+S de luu file .pdm.", vbInformation, "PowerDesigner PDM Auto-Generator"

