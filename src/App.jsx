import { Routes, Route, Navigate } from 'react-router-dom';
import ClassDetailPage from "./components/classDetail/ClassDetailPage.jsx";
import SupportLayout from './components/main/SupportLayout.jsx';
import TermsPage from './components/main/TermsPage.jsx';
import InquiryPage from './components/main/InquiryPage.jsx';

// 공통 틀
import Layout from './components/main/Layout.jsx';

// 각 페이지
import MainPage from './components/main/MainPage.jsx';
import Login from './components/login/Login.jsx'
import FindAccountPage from './components/login/FindAccountPage.jsx';
import PasswordlessResetPage from './components/login/PasswordlessResetPage.jsx';
import Signup from './components/signup/Signup.jsx';
import SocialResultPage from './components/login/SocialResultPage.jsx';
import CartPaymentPage from './components/cart/CartPaymentPage.jsx';
import PaymentSuccess from './components/payment/PaymentSuccess.jsx';
import PaymentFail from './components/payment/PaymentFail.jsx';
import OrderComplete from './components/payment/OrderComplete.jsx';
import ClassListPage from "./components/classList/ClassListPage.jsx";
import AdminTutorApprovalPage from './components/admin/AdminTutorApprovalPage.jsx';
import AdminMemberPage from './components/admin/AdminMemberPage.jsx';
import AdminPaymentPage from './components/admin/AdminPaymentPage.jsx';
import OperationsDashboard from './components/common/OperationsDashboard.jsx';
import InstructorLayout from './components/instructor/InstructorLayout.jsx';
import InstructorClassListPage from './components/instructor/InstructorClassListPage.jsx';
import InstructorClassFormPage from './components/instructor/InstructorClassFormPage.jsx';
import InstructorIndex from './components/instructor/InstructorIndex.jsx';
import InstructorProfilePage from './components/instructor/InstructorProfilePage.jsx';
import InstructorInquiryPage from './components/instructor/InstructorInquiryPage.jsx';
import InstructorSchedulePage from './components/instructor/InstructorSchedulePage.jsx';
import InstructorOnlineClassPage from './components/instructor/InstructorOnlineClassPage.jsx';
import StudyDashboardPage from './components/study/StudyDashboardPage.jsx';
import StudyLecturePage from './components/study/StudyLecturePage.jsx';
import StudyLectureFormPage from './components/study/StudyLectureFormPage.jsx';
import MyPageLayout from './components/mypage/MyPageLayout.jsx';
import MyAccountPage from './components/mypage/MyAccountPage.jsx';
import PasswordChangePage from './components/mypage/PasswordChangePage.jsx';
import PasswordlessSettingPage from './components/mypage/PasswordlessSettingPage.jsx';
import PasswordlessRegisterPage from './components/mypage/PasswordlessRegisterPage.jsx';
import WithdrawPage from './components/mypage/WithdrawPage.jsx';
import PaymentHistoryPage from './components/mypage/PaymentHistoryPage.jsx';
import OrderDetailPage from './components/mypage/OrderDetailPage.jsx';
import OrderRefundPage from './components/mypage/OrderRefundPage.jsx';
import StudyPostPage from "./components/study/StudyPostPage.jsx";
import StudyPostFormPage from "./components/study/StudyPostFormPage.jsx";
import AdminLayout from './components/admin/AdminLayout.jsx';
import AdminInquiryPage from './components/admin/AdminInquiryPage.jsx';
import AdminClassPage from './components/admin/AdminClassPage.jsx';
import AdminCategoryPage from './components/admin/AdminCategoryPage.jsx';
import ReservationHistoryPage from "./components/mypage/ReservationHistoryPage.jsx";
import MyReviewPage from './components/mypage/MyReviewPage.jsx';
import MyWishPage from './components/mypage/MyWishPage.jsx';
import MyClassQnaPage from './components/mypage/MyClassQnaPage.jsx';
import MyPostsLayout from './components/mypage/MyPostsLayout.jsx';
import ReviewWritePage from './components/mypage/ReviewWritePage.jsx';
import AlarmSettingPage from './components/mypage/AlarmSettingPage.jsx';
// 다른 팀원 페이지는 여기에 import 추가
// 예) import LoginPage from './components/login/LoginPage.jsx';

function App() {
    return (
        <Routes>
            {/* path 없이 element만 있는 Route = "틀" 역할 */}
            {/* 이 안에 넣은 페이지들은 전부 Layout(헤더+푸터)이 자동으로 씌워짐 */}
            <Route element={<Layout />}>
                {/* "/" 주소로 오면 MainPage를 Layout의 <Outlet /> 자리에 보여줌 */}
                <Route path="/" element={<MainPage />} />
                <Route path="/login" element={<Login />} />
                <Route path="/login/find_account" element={<FindAccountPage />} />
                <Route path="/auth/passwordless/reset" element={<PasswordlessResetPage />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/auth/social/result" element={<SocialResultPage />} />
                <Route path="/classes" element={<ClassListPage />} />
                <Route path="/classes/:classId" element={<ClassDetailPage />} />
                <Route path="/study/:classId" element={<StudyDashboardPage />} />
                <Route path="/study/:classId/:lectureId" element={<StudyLecturePage />} />
                <Route path="/study/:classId/notice/new" element={<StudyPostFormPage />} />
                <Route path="/study/:classId/notice/:postId" element={<StudyPostPage />} />
                <Route path="/study/:classId/notice/:postId/edit" element={<StudyPostFormPage />} />
                <Route path="/study/:classId/:lectureId/edit" element={<StudyLectureFormPage />} />
                <Route path="/carts" element={<CartPaymentPage />} />
                <Route path="/payment/success" element={<PaymentSuccess />} />
                <Route path="/payment/fail" element={<PaymentFail />} />
                <Route path="/order/complete" element={<OrderComplete />} />
                <Route path="/auth/account" element={<MyPageLayout figmaWidth />}>
                    <Route index element={<MyAccountPage />} />
                    <Route path="password" element={<PasswordChangePage />} />
                    <Route path="passwordless" element={<PasswordlessSettingPage basePath="/auth/account/passwordless" />} />
                    <Route path="passwordless/register" element={<PasswordlessRegisterPage basePath="/auth/account/passwordless" />} />
                </Route>
                <Route path="/my" element={<MyPageLayout />}>
                    <Route path="account" element={<Navigate to="/auth/account" replace />} />
                    <Route
                        path="classes"
                        element={<ReservationHistoryPage />}
                    />
                    <Route
                        path="classes/:reservationId/review"
                        element={<ReviewWritePage />}
                    />
                    <Route path="posts" element={<MyPostsLayout />}>
                        <Route index element={<Navigate to="likes" replace />} />
                        <Route path="likes" element={<MyWishPage />} />
                        <Route path="reviews" element={<MyReviewPage />} />
                        <Route path="questions" element={<MyClassQnaPage />} />
                    </Route>
                    <Route path="orders" element={<PaymentHistoryPage />} />
                    <Route path="orders/:orderNo" element={<OrderDetailPage />} />
                    <Route path="orders/:orderNo/refund" element={<OrderRefundPage />} />
                    <Route path="alarm" element={<AlarmSettingPage />} />
                </Route>
                {/* 고객센터 화면은 왼쪽 메뉴 틀(SupportLayout)을 한 번 더 씌움 */}
                <Route element={<SupportLayout />}>
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/support/inquiry" element={<InquiryPage />} />
                </Route>
                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<OperationsDashboard mode="admin" />} />
                    <Route path="tutors" element={<AdminTutorApprovalPage />} />
                    <Route path="inquiry" element={<AdminInquiryPage />} />
                    <Route path="member" element={<AdminMemberPage />} />
                    <Route path="classes" element={<AdminClassPage />} />
                    <Route path="category" element={<AdminCategoryPage />} />
                    <Route path="payments" element={<AdminPaymentPage />} />
                    <Route path="passwordless" element={<PasswordlessSettingPage basePath="/admin/passwordless" />} />
                    <Route path="passwordless/register" element={<PasswordlessRegisterPage basePath="/admin/passwordless" />} />
                </Route>
                <Route path="/instructor" element={<InstructorLayout />}>
                    <Route index element={<InstructorIndex />} />
                    <Route path="application" element={<Navigate to="/instructor" replace />} />
                    <Route path="classes" element={<InstructorClassListPage />} />
                    <Route path="classes/new" element={<InstructorClassFormPage />} />
                    <Route path="classes/:classId/edit" element={<InstructorClassFormPage />} />
                    <Route path="classes/:classId/schedules" element={<InstructorSchedulePage />} />
                    <Route path="classes/:classId/students" element={<InstructorSchedulePage />} />
                    <Route path="classes/:classId/lectures" element={<InstructorOnlineClassPage />} />
                    <Route path="dashboard" element={<OperationsDashboard mode="tutor" />} />
                    <Route path="profile" element={<InstructorProfilePage />} />
                    <Route path="profile/password" element={<PasswordChangePage />} />
                    <Route path="profile/inquiries" element={<InstructorInquiryPage />} />
                </Route>
                {/* 다른 팀원은 아래에 자기 페이지 한 줄씩 추가 */}
                {/* 예) <Route path="/auth/login" element={<LoginPage />} /> */}
            </Route>

            {/* 탈퇴 화면은 피그마의 간단한 헤더를 사용 */}
            <Route path="/auth/withdraw" element={<WithdrawPage />} />
        </Routes>
    );
}

export default App;
