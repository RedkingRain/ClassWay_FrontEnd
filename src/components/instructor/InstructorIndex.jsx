import { Navigate, useOutletContext } from 'react-router-dom';
import InstructorApplicationPage from './InstructorApplicationPage.jsx';

function InstructorIndex() {
    const { tutorStatus } = useOutletContext();
    return tutorStatus === 'APPROVED'
        ? <Navigate to="dashboard" replace />
        : <InstructorApplicationPage />;
}

export default InstructorIndex;
