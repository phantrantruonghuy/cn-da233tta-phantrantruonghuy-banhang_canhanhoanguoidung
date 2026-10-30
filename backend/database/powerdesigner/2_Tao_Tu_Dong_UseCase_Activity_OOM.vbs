' =============================================================================
' SCRIPT TỰ ĐỘNG VẼ SƠ ĐỒ USE CASE & ACTIVITY TRONG SAP / SYBASE POWERDESIGNER
' Dự án: Website Bán Điện Thoại - Thế Giới Di Động (OOM - Object Oriented Model)
' Cách chạy trong PowerDesigner (Mọi phiên bản 15.x / 16.x):
'   1. Mở phần mềm PowerDesigner
'   2. Nhấn tổ hợp phím Ctrl + Shift + X (hoặc vào menu Tools -> Execute Commands -> Edit/Run Script...)
'   3. Bấm biểu tượng Open (Ctrl+O) chọn file .vbs này (hoặc Copy & Paste toàn bộ nội dung vào)
'   4. Bấm nút Run (F5) -> PowerDesigner sẽ TỰ ĐỘNG VẼ toàn bộ 3 Sơ đồ Use Case & 4 Sơ đồ Activity!
'   5. Bạn có thể tự do kéo thả, sửa chữ, đổi màu và bấm Ctrl+S để lưu thành file .oom!
' =============================================================================

Option Explicit

Dim mdl
Set mdl = CreateModel(PdOOM.cls_Model, "|Language=Analysis|Diagram=UseCaseDiagram")
mdl.Name = "Website_Ban_Dien_Thoai_OOM"
mdl.Code = "Website_Ban_Dien_Thoai_OOM"

' =============================================================================
' HELPER FUNCTIONS CHO USE CASE DIAGRAM
' =============================================================================
Function CreateOrGetActor(model, aName, aCode)
   Dim act
   For Each act In model.Actors
      If act.Code = aCode Then
         Set CreateOrGetActor = act
         Exit Function
      End If
   Next
   Set act = model.Actors.CreateNew()
   act.Name = aName
   act.Code = aCode
   Set CreateOrGetActor = act
End Function

Function CreateUC(model, diag, uName, uCode)
   Dim uc
   Set uc = model.UseCases.CreateNew()
   uc.Name = uName
   uc.Code = uCode
   diag.AttachObject uc
   Set CreateUC = uc
End Function

Sub LinkActorToUC(model, diag, actorObj, ucObj)
   On Error Resume Next
   Dim assoc
   Set assoc = model.UseCaseAssociations.CreateNew()
   Set assoc.Source = actorObj
   Set assoc.Destination = ucObj
   diag.AttachLinkObject assoc
   On Error GoTo 0
End Sub

Sub LinkUCDependency(model, diag, fromUC, toUC, stereoText)
   On Error Resume Next
   Dim dep
   Set dep = model.ExtendedDependencies.CreateNew()
   Set dep.DependentObject = fromUC
   Set dep.InfluentObject = toUC
   dep.Stereotype = stereoText
   diag.AttachLinkObject dep
   On Error GoTo 0
End Sub

Sub LinkActorInheritance(model, diag, parentActor, childActor)
   On Error Resume Next
   Dim gen
   Set gen = model.Generalizations.CreateNew()
   Set gen.ParentObject = parentActor
   Set gen.ChildObject = childActor
   diag.AttachLinkObject gen
   On Error GoTo 0
End Sub

' =============================================================================
' 1. SƠ ĐỒ USE CASE TỔNG QUÁT (UC01_UseCase_TongQuat)
' =============================================================================
Dim ucDiag1
Set ucDiag1 = mdl.UseCaseDiagrams.Item(0)
ucDiag1.Name = "UC01_UseCase_TongQuat"
ucDiag1.Code = "UC01_UseCase_TongQuat"

Dim actGuest, actCustomer, actAdmin
Set actGuest = CreateOrGetActor(mdl, "Khach vang lai (Guest)", "ACTOR_GUEST")
Set actCustomer = CreateOrGetActor(mdl, "Khach hang thanh vien (Customer)", "ACTOR_CUSTOMER")
Set actAdmin = CreateOrGetActor(mdl, "Quan tri vien (Admin)", "ACTOR_ADMIN")

ucDiag1.AttachObject actGuest
ucDiag1.AttachObject actCustomer
ucDiag1.AttachObject actAdmin

' Kế thừa: Customer kế thừa Guest
LinkActorInheritance mdl, ucDiag1, actGuest, actCustomer

' Các Use Case của Guest
Dim ucBrowse, ucDetail, ucInvoice, ucAuth
Set ucBrowse = CreateUC(mdl, ucDiag1, "Xem Trang chu & Tim kiem SP", "UC_BROWSE")
Set ucDetail = CreateUC(mdl, ucDiag1, "Xem Chi tiet Dien thoai & Phu kien", "UC_DETAIL")
Set ucInvoice = CreateUC(mdl, ucDiag1, "Tra cuu Hoa don (Ma DH + SDT)", "UC_INVOICE")
Set ucAuth = CreateUC(mdl, ucDiag1, "Dang nhap / Dang ky Tai khoan", "UC_AUTH")

LinkActorToUC mdl, ucDiag1, actGuest, ucBrowse
LinkActorToUC mdl, ucDiag1, actGuest, ucDetail
LinkActorToUC mdl, ucDiag1, actGuest, ucInvoice
LinkActorToUC mdl, ucDiag1, actGuest, ucAuth

' Các Use Case của Customer
Dim ucSurvey, ucRecommend, ucCart, ucCheckout, ucProfile, ucReview
Set ucSurvey = CreateUC(mdl, ucDiag1, "Khao sat Ca nhan hoa (6 cau hoi)", "UC_SURVEY")
Set ucRecommend = CreateUC(mdl, ucDiag1, "Xem Goi y SP Hybrid (Danh cho ban)", "UC_RECOMMEND")
Set ucCart = CreateUC(mdl, ucDiag1, "Them & Quan ly Gio hang", "UC_CART")
Set ucCheckout = CreateUC(mdl, ucDiag1, "Dat hang & Thanh toan (COD/Banking/MoMo)", "UC_CHECKOUT")
Set ucProfile = CreateUC(mdl, ucDiag1, "Quan ly Ho so & So dia chi", "UC_PROFILE")
Set ucReview = CreateUC(mdl, ucDiag1, "Gui Danh gia & Binh luan SP", "UC_REVIEW")

LinkActorToUC mdl, ucDiag1, actCustomer, ucSurvey
LinkActorToUC mdl, ucDiag1, actCustomer, ucRecommend
LinkActorToUC mdl, ucDiag1, actCustomer, ucCart
LinkActorToUC mdl, ucDiag1, actCustomer, ucCheckout
LinkActorToUC mdl, ucDiag1, actCustomer, ucProfile
LinkActorToUC mdl, ucDiag1, actCustomer, ucReview

' Quan hệ <<include>> và <<extend>>
LinkUCDependency mdl, ucDiag1, ucSurvey, ucAuth, "extend"
LinkUCDependency mdl, ucDiag1, ucCart, ucAuth, "include"
LinkUCDependency mdl, ucDiag1, ucCheckout, ucCart, "include"

' Các Use Case của Admin
Dim ucAdmLogin, ucAdmDash, ucAdmPhone, ucAdmAcc, ucAdmOrder, ucAdmUser, ucAdmSetting
Set ucAdmLogin = CreateUC(mdl, ucDiag1, "Dang nhap Admin (TK / Google OAuth)", "UC_ADM_LOGIN")
Set ucAdmDash = CreateUC(mdl, ucDiag1, "Xem Dashboard Thong ke Doanh thu", "UC_ADM_DASH")
Set ucAdmPhone = CreateUC(mdl, ucDiag1, "Quan ly Dien thoai (CRUD)", "UC_ADM_PHONE")
Set ucAdmAcc = CreateUC(mdl, ucDiag1, "Quan ly Phu kien (CRUD)", "UC_ADM_ACC")
Set ucAdmOrder = CreateUC(mdl, ucDiag1, "Quan ly & Duyet Trang thai Don hang", "UC_ADM_ORDER")
Set ucAdmUser = CreateUC(mdl, ucDiag1, "Quan ly Khach hang & Duyet Danh gia", "UC_ADM_USER")
Set ucAdmSetting = CreateUC(mdl, ucDiag1, "Cau hinh He thong & Google Client ID", "UC_ADM_SETTING")

LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmLogin
LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmDash
LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmPhone
LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmAcc
LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmOrder
LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmUser
LinkActorToUC mdl, ucDiag1, actAdmin, ucAdmSetting

LinkUCDependency mdl, ucDiag1, ucAdmDash, ucAdmLogin, "include"
LinkUCDependency mdl, ucDiag1, ucAdmPhone, ucAdmLogin, "include"
LinkUCDependency mdl, ucDiag1, ucAdmOrder, ucAdmLogin, "include"

ucDiag1.AutoLayout()

' =============================================================================
' 2. SƠ ĐỒ USE CASE PHÂN RÃ KHÁCH HÀNG (UC02_PhanRa_KhachHang)
' =============================================================================
Dim ucDiag2
Set ucDiag2 = mdl.UseCaseDiagrams.CreateNew()
ucDiag2.Name = "UC02_PhanRa_KhachHang_MuaSam"
ucDiag2.Code = "UC02_PhanRa_KhachHang_MuaSam"
ucDiag2.AttachObject actCustomer

Dim ucSubPayCOD, ucSubPayBank, ucSubPayMomo, ucSubAddr, ucSubWish
Set ucSubPayCOD = CreateUC(mdl, ucDiag2, "Thanh toan Tien mat (COD)", "UC_SUB_COD")
Set ucSubPayBank = CreateUC(mdl, ucDiag2, "Chuyen khoan Ngan hang (VietQR)", "UC_SUB_BANK")
Set ucSubPayMomo = CreateUC(mdl, ucDiag2, "Thanh toan Vi dien tu MoMo", "UC_SUB_MOMO")
Set ucSubAddr = CreateUC(mdl, ucDiag2, "Quan ly So dia chi (user_addresses)", "UC_SUB_ADDR")
Set ucSubWish = CreateUC(mdl, ucDiag2, "Quan ly SP Yeu thich (user_wishlists)", "UC_SUB_WISH")

ucDiag2.AttachObject ucAuth
ucDiag2.AttachObject ucCart
ucDiag2.AttachObject ucCheckout
ucDiag2.AttachObject ucProfile

LinkActorToUC mdl, ucDiag2, actCustomer, ucAuth
LinkActorToUC mdl, ucDiag2, actCustomer, ucCart
LinkActorToUC mdl, ucDiag2, actCustomer, ucCheckout
LinkActorToUC mdl, ucDiag2, actCustomer, ucProfile

LinkUCDependency mdl, ucDiag2, ucSubPayCOD, ucCheckout, "extend"
LinkUCDependency mdl, ucDiag2, ucSubPayBank, ucCheckout, "extend"
LinkUCDependency mdl, ucDiag2, ucSubPayMomo, ucCheckout, "extend"
LinkUCDependency mdl, ucDiag2, ucSubAddr, ucProfile, "include"
LinkUCDependency mdl, ucDiag2, ucSubWish, ucProfile, "extend"

ucDiag2.AutoLayout()

' =============================================================================
' 3. SƠ ĐỒ USE CASE PHÂN RÃ ADMIN (UC03_PhanRa_QuanTriVien)
' =============================================================================
Dim ucDiag3
Set ucDiag3 = mdl.UseCaseDiagrams.CreateNew()
ucDiag3.Name = "UC03_PhanRa_QuanTriVien_Admin"
ucDiag3.Code = "UC03_PhanRa_QuanTriVien_Admin"
ucDiag3.AttachObject actAdmin

Dim ucSubGoogleOAuth, ucSubOrderApprove, ucSubReviewMod
Set ucSubGoogleOAuth = CreateUC(mdl, ucDiag3, "Lien ket Google that qua Trinh duyet (OAuth 2.0)", "UC_SUB_GOOGLE_ADMIN")
Set ucSubOrderApprove = CreateUC(mdl, ucDiag3, "Chuyen trang thai (Pending->Processing->Shipping->Completed)", "UC_SUB_ORDER_STEP")
Set ucSubReviewMod = CreateUC(mdl, ucDiag3, "Kiem duyet Danh gia (Approved / Rejected)", "UC_SUB_REVIEW_MOD")

ucDiag3.AttachObject ucAdmLogin
ucDiag3.AttachObject ucAdmPhone
ucDiag3.AttachObject ucAdmOrder
ucDiag3.AttachObject ucAdmUser

LinkActorToUC mdl, ucDiag3, actAdmin, ucAdmLogin
LinkActorToUC mdl, ucDiag3, actAdmin, ucAdmPhone
LinkActorToUC mdl, ucDiag3, actAdmin, ucAdmOrder
LinkActorToUC mdl, ucDiag3, actAdmin, ucAdmUser

LinkUCDependency mdl, ucDiag3, ucSubGoogleOAuth, ucAdmLogin, "extend"
LinkUCDependency mdl, ucDiag3, ucAdmOrder, ucSubOrderApprove, "include"
LinkUCDependency mdl, ucDiag3, ucAdmUser, ucSubReviewMod, "include"

ucDiag3.AutoLayout()

' =============================================================================
' HELPER FUNCTIONS CHO ACTIVITY DIAGRAM (CÓ SWIMLANES)
' =============================================================================
Function CreateSwimlane(model, diag, sName, sCode)
   Dim ou
   For Each ou In model.OrganizationUnits
      If ou.Code = sCode Then
         diag.AttachObject ou
         Set CreateSwimlane = ou
         Exit Function
      End If
   Next
   Set ou = model.OrganizationUnits.CreateNew()
   ou.Name = sName
   ou.Code = sCode
   diag.AttachObject ou
   Set CreateSwimlane = ou
End Function

Function CreateAct(model, diag, swimlaneObj, aName, aCode)
   Dim act
   Set act = model.Activities.CreateNew()
   act.Name = aName
   act.Code = aCode
   On Error Resume Next
   If Not (swimlaneObj Is Nothing) Then
      Set act.OrganizationUnit = swimlaneObj
   End If
   On Error GoTo 0
   diag.AttachObject act
   Set CreateAct = act
End Function

Function CreateDec(model, diag, dName, dCode)
   Dim dec
   Set dec = model.Decisions.CreateNew()
   dec.Name = dName
   dec.Code = dCode
   diag.AttachObject dec
   Set CreateDec = dec
End Function

Function CreateStartNode(model, diag, sCode)
   Dim st
   Set st = model.Starts.CreateNew()
   st.Name = sCode
   st.Code = sCode
   diag.AttachObject st
   Set CreateStartNode = st
End Function

Function CreateEndNode(model, diag, eCode)
   Dim en
   Set en = model.Ends.CreateNew()
   en.Name = eCode
   en.Code = eCode
   diag.AttachObject en
   Set CreateEndNode = en
End Function

Sub ConnectFlow(model, diag, srcObj, dstObj, guardCond)
   On Error Resume Next
   Dim fl
   Set fl = model.Flows.CreateNew()
   Set fl.Source = srcObj
   Set fl.Destination = dstObj
   If guardCond <> "" Then
      fl.ConditionAlias = guardCond
   End If
   diag.AttachLinkObject fl
   On Error GoTo 0
End Sub

' =============================================================================
' 4. ACTIVITY DIAGRAM 1: ĐĂNG NHẬP & KHẢO SÁT CÁ NHÂN HÓA
' =============================================================================
Dim adDiag1
Set adDiag1 = mdl.ActivityDiagrams.CreateNew()
adDiag1.Name = "AD01_DangNhap_KhaoSat_CaNhanHoa"
adDiag1.Code = "AD01_DangNhap_KhaoSat_CaNhanHoa"

Dim swUser, swSys, swDB
Set swUser = CreateSwimlane(mdl, adDiag1, "Khach Hang (Customer)", "SW_CUSTOMER")
Set swSys = CreateSwimlane(mdl, adDiag1, "He Thong Website (Frontend + API)", "SW_SYSTEM")
Set swDB = CreateSwimlane(mdl, adDiag1, "CSDL MySQL (phone_store_db)", "SW_MYSQL")

Dim s1, a1_1, a1_2, d1_1, a1_err, d1_2, a1_3, a1_4, a1_5, a1_6, e1
Set s1 = CreateStartNode(mdl, adDiag1, "Start_AD1")
Set a1_1 = CreateAct(mdl, adDiag1, swUser, "Nhap Email/Mat khau hoac Google Login", "ACT1_INPUT")
Set a1_2 = CreateAct(mdl, adDiag1, swSys, "POST /api/auth/login Xac thuc & Cap JWT", "ACT1_VERIFY")
Set d1_1 = CreateDec(mdl, adDiag1, "Thong tin hop le?", "DEC1_VALID")
Set a1_err = CreateAct(mdl, adDiag1, swUser, "Hien thi thong bao loi dang nhap", "ACT1_ERR")
Set d1_2 = CreateDec(mdl, adDiag1, "Da hoan thanh Khao sat (is_survey_completed)?", "DEC1_SURVEY")
Set a1_3 = CreateAct(mdl, adDiag1, swUser, "Tra loi 6 cau hoi Khao sat (Hang, Gia, Nhu cau, RAM, Pin)", "ACT1_SURVEY")
Set a1_4 = CreateAct(mdl, adDiag1, swDB, "Luu bang user_preferences & Cap nhat is_survey_completed=1", "ACT1_SAVEDB")
Set a1_5 = CreateAct(mdl, adDiag1, swSys, "Cham diem Goi y Hybrid (Survey + Lich su xem + Ban chay)", "ACT1_HYBRID")
Set a1_6 = CreateAct(mdl, adDiag1, swUser, "Hien thi Trang chu kem khoi Goi y Danh cho ban", "ACT1_HOME")
Set e1 = CreateEndNode(mdl, adDiag1, "End_AD1")

ConnectFlow mdl, adDiag1, s1, a1_1, ""
ConnectFlow mdl, adDiag1, a1_1, a1_2, ""
ConnectFlow mdl, adDiag1, a1_2, d1_1, ""
ConnectFlow mdl, adDiag1, d1_1, a1_err, "[Sai thong tin]"
ConnectFlow mdl, adDiag1, a1_err, a1_1, ""
ConnectFlow mdl, adDiag1, d1_1, d1_2, "[Hop le]"
ConnectFlow mdl, adDiag1, d1_2, a1_3, "[Chua khao sat = 0]"
ConnectFlow mdl, adDiag1, a1_3, a1_4, ""
ConnectFlow mdl, adDiag1, a1_4, a1_5, ""
ConnectFlow mdl, adDiag1, d1_2, a1_5, "[Da khao sat = 1]"
ConnectFlow mdl, adDiag1, a1_5, a1_6, ""
ConnectFlow mdl, adDiag1, a1_6, e1, ""

adDiag1.AutoLayout()

' =============================================================================
' 5. ACTIVITY DIAGRAM 2: THÊM GIỎ HÀNG (BẮT BUỘC ĐĂNG NHẬP)
' =============================================================================
Dim adDiag2
Set adDiag2 = mdl.ActivityDiagrams.CreateNew()
adDiag2.Name = "AD02_ThemGioHang_BatBuocDangNhap"
adDiag2.Code = "AD02_ThemGioHang_BatBuocDangNhap"

Dim s2, a2_1, a2_2, d2_1, a2_alert, a2_login, d2_2, a2_inc, a2_new, a2_save, a2_toast, e2
Set s2 = CreateStartNode(mdl, adDiag2, "Start_AD2")
Set a2_1 = CreateAct(mdl, adDiag2, swUser, "Bam nut Them vao gio / Mua ngay", "ACT2_CLICK")
Set a2_2 = CreateAct(mdl, adDiag2, swSys, "Kiem tra currentUser & authToken", "ACT2_CHECK")
Set d2_1 = CreateDec(mdl, adDiag2, "Da dang nhap?", "DEC2_AUTH")
Set a2_alert = CreateAct(mdl, adDiag2, swUser, "Thong bao: Vui long dang nhap moi duoc them vao gio hang!", "ACT2_ALERT")
Set a2_login = CreateAct(mdl, adDiag2, swUser, "Chuyen huong sang trang dangnhap.html (#cartCount = 0)", "ACT2_GOLG")
Set d2_2 = CreateDec(mdl, adDiag2, "SP da co trong gio?", "DEC2_EXIST")
Set a2_inc = CreateAct(mdl, adDiag2, swSys, "Tang so luong san pham (+1)", "ACT2_INC")
Set a2_new = CreateAct(mdl, adDiag2, swSys, "Them san pham moi vao mang gio hang", "ACT2_NEW")
Set a2_save = CreateAct(mdl, adDiag2, swDB, "Luu gio hang & Cap nhat so luong #cartCount", "ACT2_SAVE")
Set a2_toast = CreateAct(mdl, adDiag2, swUser, "Hien thi thong bao Da them vao gio hang", "ACT2_TOAST")
Set e2 = CreateEndNode(mdl, adDiag2, "End_AD2")

ConnectFlow mdl, adDiag2, s2, a2_1, ""
ConnectFlow mdl, adDiag2, a2_1, a2_2, ""
ConnectFlow mdl, adDiag2, a2_2, d2_1, ""
ConnectFlow mdl, adDiag2, d2_1, a2_alert, "[Chua dang nhap]"
ConnectFlow mdl, adDiag2, a2_alert, a2_login, ""
ConnectFlow mdl, adDiag2, a2_login, e2, ""
ConnectFlow mdl, adDiag2, d2_1, d2_2, "[Da dang nhap]"
ConnectFlow mdl, adDiag2, d2_2, a2_inc, "[Da co]"
ConnectFlow mdl, adDiag2, d2_2, a2_new, "[Chua co]"
ConnectFlow mdl, adDiag2, a2_inc, a2_save, ""
ConnectFlow mdl, adDiag2, a2_new, a2_save, ""
ConnectFlow mdl, adDiag2, a2_save, a2_toast, ""
ConnectFlow mdl, adDiag2, a2_toast, e2, ""

adDiag2.AutoLayout()

' =============================================================================
' 6. ACTIVITY DIAGRAM 3: ĐẶT HÀNG & THANH TOÁN (3 PHƯƠNG THỨC)
' =============================================================================
Dim adDiag3
Set adDiag3 = mdl.ActivityDiagrams.CreateNew()
adDiag3.Name = "AD03_DatHang_ThanhToan_3PhuongThuc"
adDiag3.Code = "AD03_DatHang_ThanhToan_3PhuongThuc"

Dim s3, a3_1, a3_2, d3_1, a3_qr, a3_post, a3_db1, a3_db2, a3_done, e3
Set s3 = CreateStartNode(mdl, adDiag3, "Start_AD3")
Set a3_1 = CreateAct(mdl, adDiag3, swUser, "Nhap thong tin nhan hang hoac chon So dia chi", "ACT3_INFO")
Set a3_2 = CreateAct(mdl, adDiag3, swUser, "Chon PT Thanh toan: COD | Chuyen khoan | Vi MoMo", "ACT3_PAY")
Set d3_1 = CreateDec(mdl, adDiag3, "Phuong thuc thanh toan?", "DEC3_METHOD")
Set a3_qr = CreateAct(mdl, adDiag3, swSys, "Hien thi Modal QR (VietQR / MoMo) & Xac nhan", "ACT3_QR")
Set a3_post = CreateAct(mdl, adDiag3, swSys, "Gui POST /api/orders kem JWT Token", "ACT3_POST")
Set a3_db1 = CreateAct(mdl, adDiag3, swDB, "INSERT bang orders (order_code, user_id, payment_method)", "ACT3_DB1")
Set a3_db2 = CreateAct(mdl, adDiag3, swDB, "INSERT bang order_items & Tao user_notifications", "ACT3_DB2")
Set a3_done = CreateAct(mdl, adDiag3, swUser, "Xoa gio hang & Hien thi Ma don hang thanh cong", "ACT3_DONE")
Set e3 = CreateEndNode(mdl, adDiag3, "End_AD3")

ConnectFlow mdl, adDiag3, s3, a3_1, ""
ConnectFlow mdl, adDiag3, a3_1, a3_2, ""
ConnectFlow mdl, adDiag3, a3_2, d3_1, ""
ConnectFlow mdl, adDiag3, d3_1, a3_qr, "[Banking / MoMo]"
ConnectFlow mdl, adDiag3, a3_qr, a3_post, ""
ConnectFlow mdl, adDiag3, d3_1, a3_post, "[COD]"
ConnectFlow mdl, adDiag3, a3_post, a3_db1, ""
ConnectFlow mdl, adDiag3, a3_db1, a3_db2, ""
ConnectFlow mdl, adDiag3, a3_db2, a3_done, ""
ConnectFlow mdl, adDiag3, a3_done, e3, ""

adDiag3.AutoLayout()

' =============================================================================
' 7. ACTIVITY DIAGRAM 4: ADMIN ĐĂNG NHẬP GOOGLE & DUYỆT ĐƠN HÀNG
' =============================================================================
Dim adDiag4
Set adDiag4 = mdl.ActivityDiagrams.CreateNew()
adDiag4.Name = "AD04_Admin_GoogleLogin_DuyetDonHang"
adDiag4.Code = "AD04_Admin_GoogleLogin_DuyetDonHang"

Dim s4, a4_1, a4_2, d4_1, a4_deny, a4_jwt, a4_dash, a4_put, a4_db, e4
Set s4 = CreateStartNode(mdl, adDiag4, "Start_AD4")
Set a4_1 = CreateAct(mdl, adDiag4, swUser, "Admin bam Dang nhap bang Google tren admin/login.html", "ACT4_CLICK")
Set a4_2 = CreateAct(mdl, adDiag4, swSys, "Mo Popup /api/auth/google/admin & Xac thuc Google ID Token", "ACT4_POPUP")
Set d4_1 = CreateDec(mdl, adDiag4, "Email Google hop le & role=admin?", "DEC4_ADMIN")
Set a4_deny = CreateAct(mdl, adDiag4, swUser, "Tu choi truy cap (403 Forbidden)", "ACT4_DENY")
Set a4_jwt = CreateAct(mdl, adDiag4, swDB, "Dong bo role='admin' & Cap JWT Admin Token", "ACT4_JWT")
Set a4_dash = CreateAct(mdl, adDiag4, swUser, "Vao Dashboard Quan ly Don hang & Chon cap nhat trang thai", "ACT4_DASH")
Set a4_put = CreateAct(mdl, adDiag4, swSys, "Goi PUT /api/orders/:id/status (pending->processing->shipping->completed)", "ACT4_PUT")
Set a4_db = CreateAct(mdl, adDiag4, swDB, "UPDATE bang orders (Neu completed -> payment_status='paid')", "ACT4_DB")
Set e4 = CreateEndNode(mdl, adDiag4, "End_AD4")

ConnectFlow mdl, adDiag4, s4, a4_1, ""
ConnectFlow mdl, adDiag4, a4_1, a4_2, ""
ConnectFlow mdl, adDiag4, a4_2, d4_1, ""
ConnectFlow mdl, adDiag4, d4_1, a4_deny, "[Khong hop le]"
ConnectFlow mdl, adDiag4, a4_deny, e4, ""
ConnectFlow mdl, adDiag4, d4_1, a4_jwt, "[Hop le]"
ConnectFlow mdl, adDiag4, a4_jwt, a4_dash, ""
ConnectFlow mdl, adDiag4, a4_dash, a4_put, ""
ConnectFlow mdl, adDiag4, a4_put, a4_db, ""
ConnectFlow mdl, adDiag4, a4_db, e4, ""

adDiag4.AutoLayout()

MsgBox "Da tao xong 3 So do Use Case & 4 So do Activity trong PowerDesigner OOM! Ban co the keo tha, chinh sua va nhan Ctrl+S de luu file .oom.", vbInformation, "PowerDesigner Auto-Generator"

