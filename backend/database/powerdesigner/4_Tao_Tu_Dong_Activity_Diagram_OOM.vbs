' =============================================================================
' FILE CHUYÊN BIỆT: TỰ ĐỘNG VẼ 4 SƠ ĐỒ HOẠT ĐỘNG (ACTIVITY DIAGRAM) TRONG POWERDESIGNER
' Dự án: Website Bán Điện Thoại - Thế Giới Di Động
' Cách chạy trong PowerDesigner:
'   1. Mở PowerDesigner -> Nhấn tổ hợp phím Ctrl + Shift + X
'      (hoặc vào menu Tools -> Execute Commands -> Edit/Run Script...)
'   2. Bấm Open (Ctrl+O) chọn file "4_Tao_Tu_Dong_Activity_Diagram_OOM.vbs" này
'   3. Bấm nút Run (F5) -> PowerDesigner sẽ MỞ TRỰC TIẾP 4 Sơ đồ Activity Diagram!
'   4. Nhìn vào cây thư mục bên trái (Workspace Browser) để chuyển qua lại giữa 4 sơ đồ:
'      - AD01_DangNhap_KhaoSat_CaNhanHoa
'      - AD02_ThemGioHang_BatBuocDangNhap
'      - AD03_DatHang_ThanhToan_3PhuongThuc
'      - AD04_Admin_GoogleLogin_DuyetDonHang
' =============================================================================

Option Explicit

Dim mdl
Set mdl = CreateModel(PdOOM.cls_Model, "|Language=Analysis|Diagram=ActivityDiagram")
mdl.Name = "Website_Ban_Dien_Thoai_Activity_Diagrams"
mdl.Code = "Website_Ban_Dien_Thoai_Activity_Diagrams"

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
' 1. ACTIVITY DIAGRAM 1 (MỞ MẶC ĐỊNH): ĐĂNG NHẬP & KHẢO SÁT CÁ NHÂN HÓA
' =============================================================================
Dim adDiag1
Set adDiag1 = mdl.ActivityDiagrams.Item(0)
adDiag1.Name = "AD01_DangNhap_KhaoSat_CaNhanHoa"
adDiag1.Code = "AD01_DangNhap_KhaoSat_CaNhanHoa"

Dim swUser, swSys, swDB
Set swUser = CreateSwimlane(mdl, adDiag1, "Khach Hang (Customer)", "SW_CUSTOMER")
Set swSys = CreateSwimlane(mdl, adDiag1, "He Thong Website (Frontend + API)", "SW_SYSTEM")
Set swDB = CreateSwimlane(mdl, adDiag1, "CSDL MySQL (phone_store_db)", "SW_MYSQL")

Dim s1, a1_1, a1_2, d1_1, a1_err, d1_2, a1_3, a1_4, a1_5, a1_6, e1
Set s1 = CreateStartNode(mdl, adDiag1, "Bat_Dau_AD1")
Set a1_1 = CreateAct(mdl, adDiag1, swUser, "Nhap Email/Mat khau hoac Google Login", "ACT1_INPUT")
Set a1_2 = CreateAct(mdl, adDiag1, swSys, "POST /api/auth/login Xac thuc & Cap JWT", "ACT1_VERIFY")
Set d1_1 = CreateDec(mdl, adDiag1, "Thong tin hop le?", "DEC1_VALID")
Set a1_err = CreateAct(mdl, adDiag1, swUser, "Hien thi thong bao loi dang nhap", "ACT1_ERR")
Set d1_2 = CreateDec(mdl, adDiag1, "Da Khao sat (is_survey_completed)?", "DEC1_SURVEY")
Set a1_3 = CreateAct(mdl, adDiag1, swUser, "Tra loi 6 cau hoi Khao sat (Hang, Gia, Nhu cau, RAM, Pin)", "ACT1_SURVEY")
Set a1_4 = CreateAct(mdl, adDiag1, swDB, "Luu bang user_preferences & is_survey_completed=1", "ACT1_SAVEDB")
Set a1_5 = CreateAct(mdl, adDiag1, swSys, "Cham diem Goi y Hybrid (Survey + Lich su xem + Ban chay)", "ACT1_HYBRID")
Set a1_6 = CreateAct(mdl, adDiag1, swUser, "Hien thi Trang chu kem khoi Goi y Danh cho ban", "ACT1_HOME")
Set e1 = CreateEndNode(mdl, adDiag1, "Ket_Thuc_AD1")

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
' 2. ACTIVITY DIAGRAM 2: THÊM GIỎ HÀNG (BẮT BUỘC ĐĂNG NHẬP)
' =============================================================================
Dim adDiag2
Set adDiag2 = mdl.ActivityDiagrams.CreateNew()
adDiag2.Name = "AD02_ThemGioHang_BatBuocDangNhap"
adDiag2.Code = "AD02_ThemGioHang_BatBuocDangNhap"

Dim s2, a2_1, a2_2, d2_1, a2_alert, a2_login, d2_2, a2_inc, a2_new, a2_save, a2_toast, e2
Set s2 = CreateStartNode(mdl, adDiag2, "Bat_Dau_AD2")
Set a2_1 = CreateAct(mdl, adDiag2, swUser, "Bam nut Them vao gio / Mua ngay", "ACT2_CLICK")
Set a2_2 = CreateAct(mdl, adDiag2, swSys, "Kiem tra currentUser & authToken", "ACT2_CHECK")
Set d2_1 = CreateDec(mdl, adDiag2, "Da dang nhap?", "DEC2_AUTH")
Set a2_alert = CreateAct(mdl, adDiag2, swUser, "Thong bao: Vui long dang nhap moi duoc them vao gio hang!", "ACT2_ALERT")
Set a2_login = CreateAct(mdl, adDiag2, swUser, "Chuyen huong sang dangnhap.html (#cartCount = 0)", "ACT2_GOLG")
Set d2_2 = CreateDec(mdl, adDiag2, "SP da co trong gio?", "DEC2_EXIST")
Set a2_inc = CreateAct(mdl, adDiag2, swSys, "Tang so luong san pham (+1)", "ACT2_INC")
Set a2_new = CreateAct(mdl, adDiag2, swSys, "Them san pham moi vao gio hang", "ACT2_NEW")
Set a2_save = CreateAct(mdl, adDiag2, swDB, "Luu gio hang & Cap nhat badge #cartCount", "ACT2_SAVE")
Set a2_toast = CreateAct(mdl, adDiag2, swUser, "Hien thi thong bao Da them vao gio hang", "ACT2_TOAST")
Set e2 = CreateEndNode(mdl, adDiag2, "Ket_Thuc_AD2")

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
' 3. ACTIVITY DIAGRAM 3: ĐẶT HÀNG & THANH TOÁN (COD / BANKING / MOMO)
' =============================================================================
Dim adDiag3
Set adDiag3 = mdl.ActivityDiagrams.CreateNew()
adDiag3.Name = "AD03_DatHang_ThanhToan_3PhuongThuc"
adDiag3.Code = "AD03_DatHang_ThanhToan_3PhuongThuc"

Dim s3, a3_1, a3_2, d3_1, a3_qr, a3_post, a3_db1, a3_db2, a3_done, e3
Set s3 = CreateStartNode(mdl, adDiag3, "Bat_Dau_AD3")
Set a3_1 = CreateAct(mdl, adDiag3, swUser, "Nhap thong tin nhan hang hoac chon So dia chi", "ACT3_INFO")
Set a3_2 = CreateAct(mdl, adDiag3, swUser, "Chon PT Thanh toan: COD | Chuyen khoan | Vi MoMo", "ACT3_PAY")
Set d3_1 = CreateDec(mdl, adDiag3, "Phuong thuc thanh toan?", "DEC3_METHOD")
Set a3_qr = CreateAct(mdl, adDiag3, swSys, "Hien thi Modal QR (VietQR / MoMo) & Xac nhan", "ACT3_QR")
Set a3_post = CreateAct(mdl, adDiag3, swSys, "Gui POST /api/orders kem JWT Token", "ACT3_POST")
Set a3_db1 = CreateAct(mdl, adDiag3, swDB, "INSERT bang orders (order_code, user_id, payment_method)", "ACT3_DB1")
Set a3_db2 = CreateAct(mdl, adDiag3, swDB, "INSERT bang order_items & Tao user_notifications", "ACT3_DB2")
Set a3_done = CreateAct(mdl, adDiag3, swUser, "Xoa gio hang & Hien thi Ma don hang thanh cong", "ACT3_DONE")
Set e3 = CreateEndNode(mdl, adDiag3, "Ket_Thuc_AD3")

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
' 4. ACTIVITY DIAGRAM 4: ADMIN ĐĂNG NHẬP GOOGLE & DUYỆT ĐƠN HÀNG
' =============================================================================
Dim adDiag4
Set adDiag4 = mdl.ActivityDiagrams.CreateNew()
adDiag4.Name = "AD04_Admin_GoogleLogin_DuyetDonHang"
adDiag4.Code = "AD04_Admin_GoogleLogin_DuyetDonHang"

Dim s4, a4_1, a4_2, d4_1, a4_deny, a4_jwt, a4_dash, a4_put, a4_db, e4
Set s4 = CreateStartNode(mdl, adDiag4, "Bat_Dau_AD4")
Set a4_1 = CreateAct(mdl, adDiag4, swUser, "Admin bam Dang nhap bang Google tren admin/login.html", "ACT4_CLICK")
Set a4_2 = CreateAct(mdl, adDiag4, swSys, "Mo Popup /api/auth/google/admin & Xac thuc Google ID Token", "ACT4_POPUP")
Set d4_1 = CreateDec(mdl, adDiag4, "Email Google hop le & role=admin?", "DEC4_ADMIN")
Set a4_deny = CreateAct(mdl, adDiag4, swUser, "Tu choi truy cap (403 Forbidden)", "ACT4_DENY")
Set a4_jwt = CreateAct(mdl, adDiag4, swDB, "Dong bo role='admin' & Cap JWT Admin Token", "ACT4_JWT")
Set a4_dash = CreateAct(mdl, adDiag4, swUser, "Vao Dashboard Quan ly Don hang & Chon cap nhat trang thai", "ACT4_DASH")
Set a4_put = CreateAct(mdl, adDiag4, swSys, "Goi PUT /api/orders/:id/status (pending->processing->shipping->completed)", "ACT4_PUT")
Set a4_db = CreateAct(mdl, adDiag4, swDB, "UPDATE bang orders (Neu completed -> payment_status='paid')", "ACT4_DB")
Set e4 = CreateEndNode(mdl, adDiag4, "Ket_Thuc_AD4")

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
adDiag1.OpenView()

MsgBox "Da tao xong 4 So do Activity Diagram! Nhin vao cay thu muc ben trai (Workspace) de mo tung so do AD01, AD02, AD03, AD04.", vbInformation, "PowerDesigner Activity Diagram Generator"
