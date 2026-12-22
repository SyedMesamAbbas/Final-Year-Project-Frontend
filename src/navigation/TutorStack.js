import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import TutorHome from "../screens/Tutor/TutorHome";
import TutorDrawer from "../screens/Tutor/TutorDrawer"
import TutorStudentRequest from "../screens/Tutor/TutorStudentRequest";
import TutorTodayClasses from "../screens/Tutor/TutorTodayClasses";
import TutorAllClasses from "../screens/Tutor/TutorAllClasses"
import TutorAddSubject from "../screens/Tutor/TutorAddSubject";
import TutorDashboard from "../screens/Tutor/TutorDashboard"
import TutorCourses from "../screens/Tutor/MarkCourseDoneScreen"
import MyStudent from "../screens/Tutor/MyStudentsScreen"
import Notification from "../screens/Tutor/Notification"
import TutorProfile from "../screens/Tutor/TutorProfile"
import StudentProfile from "../screens/Tutor/StudentProfile"
import History from "../screens/Tutor/History"
import PaymentScreen from "../screens/Tutor/TutorPaymentScreen"
import CancelClasses from "../screens/Tutor/TutorCancelClasses"


import { TutorGroups, TutorGroup, ClassForm } from "../screens/Attendance/TutorAttendance";
import { AttendanceReport } from "../screens/Attendance/AttendanceViews";
import { MakeupList, MakeupDetail, MakeupCreate } from "../screens/Attendance/MakeupScreens";
const Stack = createNativeStackNavigator();

const TutorStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="TutorHome" component={TutorHome} />
          <Stack.Screen
          name="TutorDrawer"
          component={TutorDrawer}
          options={{ headerShown: false, presentation: "modal" }}/>
        <Stack.Screen name="TutorStudentRequest" component={TutorStudentRequest} />
        <Stack.Screen name="TutorTodayClasses" component={TutorTodayClasses} />
        <Stack.Screen name="TutorAllClasses" component={TutorAllClasses} />
        <Stack.Screen name="TutorAddSubject" component={TutorAddSubject} />
        <Stack.Screen name="TutorProfile" component={TutorProfile} />
        <Stack.Screen name="StudentProfile" component={StudentProfile} />
        <Stack.Screen name="History" component={History} />
        <Stack.Screen name="TutorDashboard" component={TutorDashboard} />
        <Stack.Screen name="TutorCourses" component={TutorCourses} />
        <Stack.Screen name="MyStudent" component={MyStudent} />
        <Stack.Screen name="Notification" component={Notification} />
        <Stack.Screen name="PaymentScreen" component={PaymentScreen} />
        <Stack.Screen name="CancelClasses" component={CancelClasses} />
      <Stack.Screen name="TutorGroups" component={TutorGroups} />
      <Stack.Screen name="TutorGroup" component={TutorGroup} />
      <Stack.Screen name="ClassForm" component={ClassForm} />
      <Stack.Screen name="AttendanceReport" component={AttendanceReport} />
      <Stack.Screen name="MakeupList" component={MakeupList} initialParams={{ role: "tutor" }} />
      <Stack.Screen name="MakeupDetail" component={MakeupDetail} />
      <Stack.Screen name="MakeupCreate" component={MakeupCreate} />
    </Stack.Navigator>
  );
};

export default TutorStack;