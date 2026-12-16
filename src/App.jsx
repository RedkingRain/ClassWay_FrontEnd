import { lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// 공통 틀
import Layout from './components/main/Layout.jsx';
import SupportLayout from './components/main/SupportLayout.jsx';

// 첫 화면과 Layout 밖 화면은 바로 받음
import MainPage from './components/main/MainPage.jsx';
import WithdrawPage from './components/mypage/WithdrawPage.jsx';

// 처음부터 전부 받으면 첫 화면이 느려서, 그 화면에 들어갈 때 코드를 받음
const ClassDetailPage = lazy(() => import('./components/classDetail/ClassDetailPage.jsx'));
const TermsPage = lazy(() => import('./components/main/TermsPage.jsx'));
const InquiryPage = lazy(() => import('./components/main/InquiryPage.jsx'));
const Login = lazy(() => import('./components/login/Login.jsx'));
const FindAccountPage = lazy(() => import('./components/login/FindAccountPage.jsx'));
const Signup = lazy(() => import('./components/signup/Signup.jsx'));
const SocialResultPage = lazy(() => import('./components/login/SocialResultPage.jsx'));
const CartPaymentPage = lazy(() => import('./components/cart/CartPaymentPage.jsx'));
const PaymentSuccess = lazy(() => import('./components/payment/PaymentSuccess.jsx'));
const PaymentFail = lazy(() => import('./components/payment/PaymentFail.jsx'));
const OrderComplete = lazy(() => import('./components/payment/OrderComplete.jsx'));
const ClassListPage = lazy(() => import('./components/classList/ClassListPage.jsx'));
const AdminTutorApprovalPage = lazy(() => import('./components/admin/AdminTutorApprovalPage.jsx'));
const AdminMemberPage = lazy(() => import('./components/admin/AdminMemberPage.jsx'));
const AdminPaymentPage = lazy(() => import('./components/admin/AdminPaymentPage.jsx'));
const OperationsDashboard = lazy(() => import('./components/common/OperationsDashboard.jsx'));
const InstructorLayout = lazy(() => import('./components/instructor/InstructorLayout.jsx'));
const InstructorClassListPage = lazy(() => import('./components/instructor/InstructorClassListPage.jsx'));
const InstructorClassFormPage = lazy(() => import('./components/instructor/InstructorClassFormPage.jsx'));
const InstructorIndex = lazy(() => import('./components/instructor/InstructorIndex.jsx'));
const InstructorProfilePage = lazy(() => import('./components/instructor/InstructorProfilePage.jsx'));
const InstructorInquiryPage = lazy(() => import('./components/instructor/InstructorInquiryPage.jsx'));
const InstructorSchedulePage = lazy(() => import('./components/instructor/InstructorSchedulePage.jsx'));
const InstructorOnlineClassPage = lazy(() => import('./components/instructor/InstructorOnlineClassPage.jsx'));
const StudyDashboardPage = lazy(() => import('./components/study/StudyDashboardPage.jsx'));
const StudyLecturePage = lazy(() => import('./components/study/StudyLecturePage.jsx'));
const StudyLectureFormPage = lazy(() => import('./components/study/StudyLectureFormPage.jsx'));
const StudyPostPage = lazy(() => import('./components/study/StudyPostPage.jsx'));
const StudyPostFormPage = lazy(() => import('./components/study/StudyPostFormPage.jsx'));
const MyPageLayout = lazy(() => import('./components/mypage/MyPageLayout.jsx'));
const MyAccountPage = lazy(() => import('./components/mypage/MyAccountPage.jsx'));
const PasswordChangePage = lazy(() => import('./components/mypage/PasswordChangePage.jsx'));
const PasswordlessResetPage = lazy(() => import('./components/login/PasswordlessResetPage.jsx'));
const PasswordlessSettingPage = lazy(() => import('./components/mypage/PasswordlessSettingPage.jsx'));
const PasswordlessRegisterPage = lazy(() => import('./components/mypage/PasswordlessRegisterPage.jsx'));
const PaymentHistoryPage = lazy(() => import('./components/mypage/PaymentHistoryPage.jsx'));
const OrderDetailPage = lazy(() => import('./components/mypage/OrderDetailPage.jsx'));
const OrderRefundPage = lazy(() => import('./components/mypage/OrderRefundPage.jsx'));
const ReservationHistoryPage = lazy(() => import('./components/mypage/ReservationHistoryPage.jsx'));
const MyReviewPage = lazy(() => import('./components/mypage/MyReviewPage.jsx'));
const MyWishPage = lazy(() => import('./components/mypage/MyWishPage.jsx'));
const MyClassQnaPage = lazy(() => import('./components/mypage/MyClassQnaPage.jsx'));
const MyPostsLayout = lazy(() => import('./components/mypage/MyPostsLayout.jsx'));
const ReviewWritePage = lazy(() => import('./components/mypage/ReviewWritePage.jsx'));
const AlarmSettingPage = lazy(() => import('./components/mypage/AlarmSettingPage.jsx'));
const AdminLayout = lazy(() => import('./components/admin/AdminLayout.jsx'));
const AdminInquiryPage = lazy(() => import('./components/admin/AdminInquiryPage.jsx'));
const AdminClassPage = lazy(() => import('./components/admin/AdminClassPage.jsx'));
const AdminCategoryPage = lazy(() => import('./components/admin/AdminCategoryPage.jsx'));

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
