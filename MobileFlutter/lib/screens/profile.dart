import 'package:flutter/material.dart';
import 'dart:io';
import 'package:image_picker/image_picker.dart';
import '../services/patient-service.dart';
import '../models/patient.dart';

class PatientProfileScreen extends StatefulWidget {
  final int patientId;

  PatientProfileScreen({required this.patientId});

  @override
  _PatientProfileScreenState createState() => _PatientProfileScreenState();
}

class _PatientProfileScreenState extends State<PatientProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final patientService = PatientService();
  final ImagePicker _picker = ImagePicker();

  late TextEditingController firstNameController;
  late TextEditingController lastNameController;
  late TextEditingController phoneNumberController;
  late TextEditingController cityController;
  late TextEditingController postalCodeController;
  late TextEditingController newAllergyController;
  late TextEditingController newDiseaseController;

  BloodType? selectedBloodType;
  Statee? selectedStatee;
  File? profileImage;
  Patient? _existingPatient;
  String? profileImageUrl;

  bool isEditing = false;
  bool isLoading = false;
  bool showAllergyInput = false;
  bool showDiseaseInput = false;
  List<String> confirmedAllergies = [];
  List<String> confirmedDiseases = [];

  @override
  void initState() {
    super.initState();
    firstNameController = TextEditingController();
    lastNameController = TextEditingController();
    phoneNumberController = TextEditingController();
    cityController = TextEditingController();
    postalCodeController = TextEditingController();
    newAllergyController = TextEditingController();
    newDiseaseController = TextEditingController();
    fetchPatientData();
  }

  Future<void> fetchPatientData() async {
    setState(() => isLoading = true);

    final patientData = await PatientService.getPatientProfile(widget.patientId);
    setState(() => isLoading = false);

    if (patientData != null) {
      setState(() {
        _existingPatient = Patient.fromJson(patientData);
        profileImageUrl = patientService.getProfileImageUrl(widget.patientId, _existingPatient!.profileImage);
        confirmedAllergies = _existingPatient!.allergies ?? [];
        confirmedDiseases = _existingPatient!.chronicDiseases ?? [];

        firstNameController.text = _existingPatient!.firstName;
        lastNameController.text = _existingPatient!.lastName;
        phoneNumberController.text = _existingPatient!.phoneNumber;
        cityController.text = _existingPatient!.address.city;
        postalCodeController.text = _existingPatient!.address.postalCode;
        selectedBloodType = _existingPatient!.bloodType;
        selectedStatee = _existingPatient!.address.statee;
      });
    }
  }

  Future<void> _pickImage() async {
    final XFile? image = await _picker.pickImage(source: ImageSource.gallery);
    if (image != null) {
      setState(() {
        profileImage = File(image.path);
      });
      await _uploadImage();
    }
  }

  Future<void> _uploadImage() async {
    if (profileImage != null) {
      setState(() => isLoading = true);
      try {
        final result = await patientService.uploadProfileImage(widget.patientId, profileImage!);
        if (result != null) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('Profile image updated successfully')),
          );
          fetchPatientData(); 
        }
      } catch (e) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to update profile image')),
        );
      }
      setState(() => isLoading = false);
    }
  }

  void addAllergy() {
    setState(() {
      showAllergyInput = true;
    });
  }

  void confirmAllergy() {
    final allergy = newAllergyController.text.trim();
    if (allergy.isNotEmpty) {
      setState(() {
        confirmedAllergies.add(allergy);
        newAllergyController.clear();
        showAllergyInput = false;
      });
    }
  }

  void cancelAddingAllergy() {
    setState(() {
      showAllergyInput = false;
      newAllergyController.clear();
    });
  }

  void removeAllergy(int index) {
    setState(() {
      confirmedAllergies.removeAt(index);
    });
  }

  void addDisease() {
    setState(() {
      showDiseaseInput = true;
    });
  }

  void confirmDisease() {
    final disease = newDiseaseController.text.trim();
    if (disease.isNotEmpty) {
      setState(() {
        confirmedDiseases.add(disease);
        newDiseaseController.clear();
        showDiseaseInput = false;
      });
    }
  }

  void cancelAddingDisease() {
    setState(() {
      showDiseaseInput = false;
      newDiseaseController.clear();
    });
  }

  void removeDisease(int index) {
    setState(() {
      confirmedDiseases.removeAt(index);
    });
  }

  Future<void> updatePatientProfile() async {
    if (_existingPatient == null) {
      return;
    }

    final updatedData = {
      'firstName': firstNameController.text.trim(),
      'lastName': lastNameController.text.trim(),
      'phoneNumber': phoneNumberController.text.trim(),
      'bloodType': selectedBloodType?.toString().split('.').last,
      'statee': selectedStatee?.toString().split('.').last,
      'allergies': confirmedAllergies,
      'chronicDiseases': confirmedDiseases,
      'gender': _existingPatient!.gender.toString().split('.').last,
      'birthDate': _existingPatient!.birthDate,
      'address': {
        'city': cityController.text.trim(),
        'postalCode': postalCodeController.text.trim(),
        'state': selectedStatee?.toString().split('.').last,
      },
    };

    setState(() => isLoading = true);

    try {
      final response = await patientService.updatePatient(widget.patientId, updatedData);
      if (response != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Profile updated successfully')),
        );
        setState(() => isEditing = false);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to update profile')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to update profile')),
      );
    }

    setState(() => isLoading = false);
  }

  void toggleEditMode() {
    setState(() {
      isEditing = !isEditing;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(
          "Profile",
          style: TextStyle(color: const Color.fromARGB(255, 0, 0, 0)),
        ),
        backgroundColor:  Color.fromRGBO(40, 228, 196, 1.0),
        elevation: 0,
        actions: [
          IconButton(
            icon: Icon(isEditing ? Icons.save : Icons.edit),
            onPressed: () {
              if (isEditing) {
                updatePatientProfile();
              } else {
                toggleEditMode();
              }
            },
          ),
        ],
      ),
      body: isLoading
          ? Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: EdgeInsets.all(16),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Center(
                      child: Stack(
                        children: [
                          Container(
                            width: 120,
                            height: 120,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: Colors.grey[200],
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.grey.withOpacity(0.1),
                                  spreadRadius: 1,
                                  blurRadius: 10,
                                  offset: Offset(0, 2),
                                ),
                              ],
                            ),
                            child: profileImage != null
                                ? ClipRRect(
                                    borderRadius: BorderRadius.circular(60),
                                    child: Image.file(
                                      profileImage!,
                                      width: 120,
                                      height: 120,
                                      fit: BoxFit.cover,
                                    ),
                                  )
                                : profileImageUrl != null
                                    ? ClipRRect(
                                        borderRadius: BorderRadius.circular(60),
                                        child: Image.network(
                                          profileImageUrl!,
                                          width: 120,
                                          height: 120,
                                          fit: BoxFit.cover,
                                        ),
                                      )
                                    : Icon(
                                        Icons.person,
                                        size: 60,
                                        color: Colors.grey[400],
                                      ),
                          ),
                          if (isEditing)
                            Positioned(
                              bottom: 0,
                              right: 0,
                              child: Container(
                                decoration: BoxDecoration(
                                  color:  Color.fromRGBO(40, 228, 196, 1.0),
                                  shape: BoxShape.circle,
                                ),
                                child: IconButton(
                                  icon: Icon(Icons.camera_alt, color: Colors.white),
                                  onPressed: _pickImage,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    SizedBox(height: 32),
                                    Container(
                      padding: EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.grey.withOpacity(0.1),
                            spreadRadius: 1,
                            blurRadius: 10,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Personal Information',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: Color.fromARGB(255, 59, 59, 59),
                            ),
                          ),
                          SizedBox(height: 20),
                          _buildTextField(
                            label: 'First Name',
                            controller: firstNameController,
                            enabled: isEditing,
                          ),
                          SizedBox(height: 16),
                          _buildTextField(
                            label: 'Last Name',
                            controller: lastNameController,
                            enabled: isEditing,
                          ),
                          SizedBox(height: 16),
                          _buildTextField(
                            label: 'Phone Number',
                            controller: phoneNumberController,
                            enabled: isEditing,
                          ),
                        ],
                      ),
                    ),
                    SizedBox(height: 24),
                    Container(
                      padding: EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.grey.withOpacity(0.1),
                            spreadRadius: 1,
                            blurRadius: 10,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Address Information',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: Color.fromARGB(255, 54, 54, 54),
                            ),
                          ),
                          SizedBox(height: 20),
                          _buildTextField(
                            label: 'City',
                            controller: cityController,
                            enabled: isEditing,
                          ),
                          SizedBox(height: 16),
                          _buildTextField(
                            label: 'Postal Code',
                            controller: postalCodeController,
                            enabled: isEditing,
                          ),
                          SizedBox(height: 16),
                          if (isEditing)
                            DropdownButtonFormField<Statee>(
                              value: selectedStatee,
                              decoration: InputDecoration(
                                labelText: 'State',
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                focusedBorder: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                  borderSide: BorderSide( color : Color.fromRGBO(40, 228, 196, 1.0)),
                                ),
                              ),
                              items: Statee.values.map((state) {
                                return DropdownMenuItem(
                                  value: state,
                                  child: Text(state.toString().split('.').last),
                                );
                              }).toList(),
                              onChanged: (value) {
                                setState(() {
                                  selectedStatee = value;
                                });
                              },
                            )
                          else
                            _buildTextField(
                              label: 'State',
                              controller: TextEditingController(
                                text: selectedStatee?.toString().split('.').last ?? '',
                              ),
                              enabled: false,
                            ),
                        ],
                      ),
                    ),
                    SizedBox(height: 24),
                    Container(
                      padding: EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.grey.withOpacity(0.1),
                            spreadRadius: 1,
                            blurRadius: 10,
                            offset: Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Medical Information',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: Color.fromRGBO(51, 51, 51, 1),
                            ),
                          ),
                          SizedBox(height: 20),
                          if (isEditing)
                            DropdownButtonFormField<BloodType>(
                              value: selectedBloodType,
                              decoration: InputDecoration(
                                labelText: 'Blood Type',
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                focusedBorder: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(10),
                                  borderSide: BorderSide(color:  Color.fromRGBO(40, 228, 196, 1.0),
                                  ),
                                ),
                              ),
                              items: BloodType.values.map((type) {
                                return DropdownMenuItem(
                                  value: type,
                                  child: Text(type.toString().split('.').last),
                                );
                              }).toList(),
                              onChanged: (value) {
                                setState(() {
                                  selectedBloodType = value;
                                });
                              },
                            )
                          else
                            _buildTextField(
                              label: 'Blood Type',
                              controller: TextEditingController(
                                text: selectedBloodType?.toString().split('.').last ?? '',
                              ),
                              enabled: false,
                            ),
                          SizedBox(height: 24),
                          Text(
                            'Allergies',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color:  Color.fromRGBO(51, 51, 51, 1),
                            ),
                          ),
                          SizedBox(height: 12),
                          if (isEditing) ...[
                            if (showAllergyInput)
                              Row(
                                children: [
                                  Expanded(
                                    child: TextField(
                                      controller: newAllergyController,
                                      decoration: InputDecoration(
                                        hintText: 'Enter allergy',
                                        border: OutlineInputBorder(
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                        focusedBorder: OutlineInputBorder(
                                          borderRadius: BorderRadius.circular(10),
                                          borderSide: BorderSide(color:  Color.fromRGBO(
                                                40, 228, 196, 1.0),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                  IconButton(
                                    icon: Icon(Icons.check, color:  Color.fromRGBO(40, 228, 196, 1.0),
                                    ),
                                    onPressed: confirmAllergy,
                                  ),
                                  IconButton(
                                    icon: Icon(Icons.close, color: Colors.red),
                                    onPressed: cancelAddingAllergy,
                                  ),
                                ],
                              )
                            else
                              TextButton.icon(
                                icon: Icon(Icons.add, color:  Color.fromRGBO(40, 228, 196, 1.0),
                                ),
                                label: Text(
                                  'Add Allergy',
                                  style: TextStyle(color:  Color.fromRGBO(40, 228, 196, 1.0),
                                  ),
                                ),
                                onPressed: addAllergy,
                              ),
                          ],
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: confirmedAllergies.asMap().entries.map((entry) {
                              return Chip(
                                label: Text(entry.value),
                                deleteIcon: isEditing ? Icon(Icons.close, size: 18) : null,
                                onDeleted: isEditing ? () => removeAllergy(entry.key) : null,
                                backgroundColor:  Color.fromRGBO(40, 228, 196, 1.0).withOpacity(0.1),
                                labelStyle: TextStyle(color:  Color.fromRGBO(40, 228, 196, 1.0),
                                ),
                              );
                            }).toList(),
                          ),
                          SizedBox(height: 24),
                          Text(
                            'Chronic Diseases',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color:  Color.fromRGBO(51, 51, 51, 1),
                            ),
                          ),
                          SizedBox(height: 12),
                          if (isEditing) ...[
                            if (showDiseaseInput)
                              Row(
                                children: [
                                  Expanded(
                                    child: TextField(
                                      controller: newDiseaseController,
                                      decoration: InputDecoration(
                                        hintText: 'Enter disease',
                                        border: OutlineInputBorder(
                                          borderRadius: BorderRadius.circular(10),
                                        ),
                                        focusedBorder: OutlineInputBorder(
                                          borderRadius: BorderRadius.circular(10),
                                          borderSide: BorderSide(color:  Color.fromRGBO(
                                                40, 228, 196, 1.0),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                  IconButton(
                                    icon: Icon(Icons.check, color: Color.fromRGBO(40, 228, 196, 1.0),
                                    ),
                                    onPressed: confirmDisease,
                                  ),
                                  IconButton(
                                    icon: Icon(Icons.close, color: Colors.red),
                                    onPressed: cancelAddingDisease,
                                  ),
                                ],
                              )
                            else
                              TextButton.icon(
                                icon: Icon(Icons.add, color: Color.fromRGBO(40, 228, 196, 1.0),
                                ),
                                label: Text(
                                  'Add Disease',
                                  style: TextStyle(color:  Color.fromRGBO(40, 228, 196, 1.0),
                                  ),
                                ),
                                onPressed: addDisease,
                              ),
                          ],
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: confirmedDiseases.asMap().entries.map((entry) {
                              return Chip(
                                label: Text(entry.value),
                                deleteIcon: isEditing ? Icon(Icons.close, size: 18) : null,
                                onDeleted: isEditing ? () => removeDisease(entry.key) : null,
                                backgroundColor:  Color.fromRGBO(40, 228, 196, 1.0).withOpacity(0.1),
                                labelStyle: TextStyle(color: Color.fromRGBO(40, 228, 196, 1.0),
                                ),
                              );
                            }).toList(),
                          ),
                        ],
                      ),
                    ),
                    SizedBox(height: 32),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildTextField({
    required String label,
    required TextEditingController controller,
    required bool enabled,
  }) {
    return TextField(
      controller: controller,
      enabled: enabled,
      decoration: InputDecoration(
        labelText: label,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(10),
          borderSide: BorderSide(color:  Color.fromRGBO(40, 228, 196, 1.0),
          ),
        ),
        filled: true,
        fillColor: enabled ? Colors.grey[50] : Colors.grey[100],
      ),
    );
  }

  @override
  void dispose() {
    firstNameController.dispose();
    lastNameController.dispose();
    phoneNumberController.dispose();
    cityController.dispose();
    postalCodeController.dispose();
    newAllergyController.dispose();
    newDiseaseController.dispose();
    super.dispose();
  }
}
















