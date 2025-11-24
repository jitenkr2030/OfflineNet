import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  Switch,
  Modal,
  FlatList
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Phone, 
  Heart,
  User,
  Save,
  X
} from 'react-native-vector-icons';

import {
  setEmergencyContacts,
  callEmergencyContacts
} from '../store/slices/voiceCallSlice';

import {
  selectEmergencyContacts,
  selectVoiceCallError
} from '../store/slices/voiceCallSlice';

const EmergencyContactsScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const emergencyContacts = useSelector(selectEmergencyContacts);
  const error = useSelector(selectVoiceCallError);
  
  // Local state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    relationship: 'family',
    priority: 1,
    medicalInfo: '',
    isActive: true
  });

  // Relationship options
  const relationshipOptions = [
    { label: 'Family', value: 'family' },
    { label: 'Friend', value: 'friend' },
    { label: 'Medical', value: 'medical' },
    { label: 'Emergency Service', value: 'emergency_service' },
    { label: 'Neighbor', value: 'neighbor' },
    { label: 'Colleague', value: 'colleague' },
    { label: 'Other', value: 'other' }
  ];

  // Handle form submission
  const handleSaveContact = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Contact name is required');
      return;
    }

    try {
      const contactData = {
        id: editingContact?.id,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        relationship: formData.relationship,
        priority: parseInt(formData.priority),
        medicalInfo: formData.medicalInfo.trim(),
        isActive: formData.isActive
      };

      const updatedContacts = editingContact
        ? emergencyContacts.map(contact => 
            contact.id === editingContact.id ? contactData : contact
          )
        : [...emergencyContacts, { ...contactData, id: Date.now().toString() }];

      await dispatch(setEmergencyContacts({ contacts: updatedContacts }));
      
      Alert.alert('Success', 'Emergency contact saved successfully');
      resetForm();
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to save emergency contact');
    }
  };

  // Handle contact deletion
  const handleDeleteContact = (contactId) => {
    Alert.alert(
      'Delete Contact',
      'Are you sure you want to delete this emergency contact?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const updatedContacts = emergencyContacts.filter(
              contact => contact.id !== contactId
            );
            await dispatch(setEmergencyContacts({ contacts: updatedContacts }));
            Alert.alert('Success', 'Emergency contact deleted');
          }
        }
      ]
    );
  };

  // Handle edit contact
  const handleEditContact = (contact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name,
      phone: contact.phone,
      relationship: contact.relationship,
      priority: contact.priority.toString(),
      medicalInfo: contact.medicalInfo || '',
      isActive: contact.isActive
    });
    setModalVisible(true);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      relationship: 'family',
      priority: 1,
      medicalInfo: '',
      isActive: true
    });
    setEditingContact(null);
  };

  // Handle add new contact
  const handleAddContact = () => {
    resetForm();
    setModalVisible(true);
  };

  // Handle test emergency call
  const handleTestEmergencyCall = () => {
    if (emergencyContacts.length === 0) {
      Alert.alert('No Contacts', 'Please add emergency contacts first');
      return;
    }

    Alert.alert(
      'Test Emergency Call',
      'This will initiate calls to all active emergency contacts. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Test Call',
          onPress: () => dispatch(callEmergencyContacts({ emergencyType: 'TEST' }))
        }
      ]
    );
  };

  // Render contact item
  const renderContactItem = ({ item }) => (
    <View style={styles.contactCard}>
      <View style={styles.contactInfo}>
        <View style={styles.contactHeader}>
          <View style={styles.contactNameContainer}>
            <Heart 
              name="heart" 
              size={16} 
              color={item.isActive ? "#e74c3c" : "#bdc3c7"} 
            />
            <Text style={[
              styles.contactName,
              !item.isActive && styles.inactiveText
            ]}>
              {item.name}
            </Text>
          </View>
          <View style={styles.contactActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleEditContact(item)}
            >
              <Edit name="edit-2" size={16} color="#3498db" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleDeleteContact(item.id)}
            >
              <Trash2 name="trash-2" size={16} color="#e74c3c" />
            </TouchableOpacity>
          </View>
        </View>
        
        <Text style={styles.contactPhone}>
          {item.phone || 'No phone number'}
        </Text>
        
        <View style={styles.contactDetails}>
          <Text style={styles.contactRelationship}>
            {relationshipOptions.find(opt => opt.value === item.relationship)?.label || item.relationship}
          </Text>
          <Text style={styles.contactPriority}>
            Priority: {item.priority}
          </Text>
        </View>
        
        {item.medicalInfo && (
          <View style={styles.medicalInfoContainer}>
            <Text style={styles.medicalInfoLabel}>Medical Info:</Text>
            <Text style={styles.medicalInfoText}>{item.medicalInfo}</Text>
          </View>
        )}
      </View>
    </View>
  );

  // Render modal
  const renderModal = () => (
    <Modal
      visible={modalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => {
              setModalVisible(false);
              resetForm();
            }}
          >
            <X name="x" size={24} color="#2c3e50" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>
            {editingContact ? 'Edit Emergency Contact' : 'Add Emergency Contact'}
          </Text>
          <TouchableOpacity
            style={styles.modalSaveButton}
            onPress={handleSaveContact}
          >
            <Save name="save" size={20} color="#27ae60" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Name *</Text>
            <TextInput
              style={styles.textInput}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
              placeholder="Contact name"
              autoCapitalize="words"
            />
          </View>

          {/* Phone Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone Number</Text>
            <TextInput
              style={styles.textInput}
              value={formData.phone}
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
              placeholder="Phone number"
              keyboardType="phone-pad"
            />
          </View>

          {/* Relationship Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Relationship</Text>
            <View style={styles.relationshipContainer}>
              {relationshipOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.relationshipOption,
                    formData.relationship === option.value && styles.relationshipOptionActive
                  ]}
                  onPress={() => setFormData({ ...formData, relationship: option.value })}
                >
                  <Text style={[
                    styles.relationshipText,
                    formData.relationship === option.value && styles.relationshipTextActive
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Priority Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Priority (1-10, lower is higher priority)</Text>
            <TextInput
              style={styles.textInput}
              value={formData.priority.toString()}
              onChangeText={(text) => setFormData({ ...formData, priority: text })}
              placeholder="1"
              keyboardType="numeric"
              maxLength={2}
            />
          </View>

          {/* Medical Info Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Medical Information</Text>
            <TextInput
              style={[styles.textInput, styles.multilineInput]}
              value={formData.medicalInfo}
              onChangeText={(text) => setFormData({ ...formData, medicalInfo: text })}
              placeholder="Allergies, medications, medical conditions..."
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Active Toggle */}
          <View style={styles.toggleGroup}>
            <View style={styles.toggleInfo}>
              <User name="user-check" size={20} color="#3498db" />
              <Text style={styles.toggleText}>Active Contact</Text>
            </View>
            <Switch
              value={formData.isActive}
              onValueChange={(value) => setFormData({ ...formData, isActive: value })}
              trackColor={{ false: '#bdc3c7', true: '#3498db' }}
              thumbColor={formData.isActive ? '#ffffff' : '#f4f3f4'}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <X name="x" size={24} color="#2c3e50" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency Contacts</Text>
        <TouchableOpacity
          style={styles.testButton}
          onPress={handleTestEmergencyCall}
        >
          <Phone name="phone" size={20} color="#27ae60" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{emergencyContacts.length}</Text>
          <Text style={styles.statLabel}>Total Contacts</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {emergencyContacts.filter(c => c.isActive).length}
          </Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {Math.min(...emergencyContacts.map(c => c.priority), 1) || 1}
          </Text>
          <Text style={styles.statLabel}>Top Priority</Text>
        </View>
      </View>

      {/* Add Contact Button */}
      <TouchableOpacity style={styles.addButton} onPress={handleAddContact}>
        <Plus name="plus" size={24} color="white" />
        <Text style={styles.addButtonText}>Add Emergency Contact</Text>
      </TouchableOpacity>

      {/* Contacts List */}
      <FlatList
        data={emergencyContacts.sort((a, b) => a.priority - b.priority)}
        renderItem={renderContactItem}
        keyExtractor={(item) => item.id}
        style={styles.contactsList}
        contentContainerStyle={styles.contactsContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Heart name="heart" size={48} color="#bdc3c7" />
            <Text style={styles.emptyStateText}>No emergency contacts yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Add contacts who should be notified in case of emergency
            </Text>
          </View>
        }
      />

      {/* Error Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Modal */}
      {renderModal()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  testButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#d4edda',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statLabel: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 4,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3498db',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 15,
    borderRadius: 10,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  contactsList: {
    flex: 1,
  },
  contactsContainer: {
    padding: 20,
  },
  contactCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    marginBottom: 15,
    padding: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  contactInfo: {
    flex: 1,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  contactNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginLeft: 8,
  },
  inactiveText: {
    color: '#7f8c8d',
  },
  contactActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
    borderRadius: 6,
    backgroundColor: '#f8f9fa',
  },
  contactPhone: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  contactDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  contactRelationship: {
    fontSize: 14,
    color: '#3498db',
    fontWeight: '500',
  },
  contactPriority: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  medicalInfoContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
  },
  medicalInfoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e74c3c',
    marginBottom: 4,
  },
  medicalInfoText: {
    fontSize: 12,
    color: '#2c3e50',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 18,
    color: '#7f8c8d',
    marginTop: 16,
    fontWeight: '500',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#bdc3c7',
    marginTop: 8,
    textAlign: 'center',
  },
  errorContainer: {
    backgroundColor: '#f8d7da',
    padding: 15,
    margin: 20,
    borderRadius: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#e74c3c',
  },
  errorText: {
    color: '#721c24',
    fontSize: 14,
  },
  
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalCloseButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  modalSaveButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#d4edda',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#2c3e50',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  multilineInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  relationshipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -5,
  },
  relationshipOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    margin: 5,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  relationshipOptionActive: {
    backgroundColor: '#3498db',
    borderColor: '#3498db',
  },
  relationshipText: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  relationshipTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  toggleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  toggleText: {
    fontSize: 16,
    color: '#2c3e50',
    marginLeft: 10,
  },
});

export default EmergencyContactsScreen;