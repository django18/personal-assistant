import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

export const requestPermissions = async () => {
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }
    return finalStatus === 'granted';
};

export const scheduleLocalNotification = async (time: string | number | Date, message: string) => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
        console.warn("No notification permission");
        return null;
    }

    const triggerDate = new Date(time);
    if (isNaN(triggerDate.getTime())) {
        console.warn("Invalid notification time:", time);
        return { error: 'Invalid time format' };
    }

    // If time is in the past, it triggers immediately?
    if (triggerDate.getTime() < Date.now()) {
        console.warn("Notification time is in the past", time);
    }

    const id = await Notifications.scheduleNotificationAsync({
        content: {
            title: "Remind Me",
            body: message,
            sound: true
        },
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate
        },
    });
    return id;
};
