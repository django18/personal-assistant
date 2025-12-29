import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { getTasks } from '../services/DatabaseService';

export const TaskList = ({ refreshKey }: { refreshKey: number }) => {
    const [tasks, setTasks] = useState<any[]>([]);

    useEffect(() => {
        getTasks().then(setTasks);
    }, [refreshKey]);

    return (
        <View style={styles.container}>
            <Text style={styles.header}>Your Tasks</Text>
            <FlatList
                data={tasks}
                keyExtractor={item => item.id.toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                    <View style={[styles.taskItem, item.priority === 'high' && styles.highPriority]}>
                        <Text style={styles.taskTitle} numberOfLines={1}>{item.title}</Text>
                        <View style={styles.statusBadge}>
                            <Text style={styles.taskStatus}>{item.status}</Text>
                        </View>
                    </View>
                )}
                ListEmptyComponent={<Text style={styles.emptyText}>No tasks yet. Ask the agent to create one!</Text>}
                contentContainerStyle={styles.listContent}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#fff',
    },
    header: {
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 16,
        marginBottom: 8,
        color: '#333',
    },
    listContent: {
        paddingHorizontal: 16,
    },
    taskItem: {
        width: 150,
        height: 80,
        backgroundColor: '#f9f9f9',
        borderRadius: 8,
        padding: 10,
        marginRight: 10,
        borderWidth: 1,
        borderColor: '#eee',
        justifyContent: 'space-between',
    },
    highPriority: {
        borderColor: '#ffccc7',
        backgroundColor: '#fff1f0',
    },
    taskTitle: {
        fontWeight: '600',
        fontSize: 14,
    },
    statusBadge: {
        backgroundColor: '#e6f7ff',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: 'flex-start',
    },
    taskStatus: {
        fontSize: 10,
        color: '#1890ff',
        textTransform: 'uppercase',
    },
    emptyText: {
        color: '#999',
        fontStyle: 'italic',
        marginLeft: 4,
    }
});
