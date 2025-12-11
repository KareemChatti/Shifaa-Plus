import 'package:flutter/material.dart';
import './screens/LandingPage.dart';
import './screens/patientSignIn.dart';



void main() {
  runApp(MyApp());
}

class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Healthcare App',
      theme: ThemeData(
        primarySwatch: Colors.blue,
        visualDensity: VisualDensity.adaptivePlatformDensity,
      ),
      initialRoute: '/',
      routes: {
        '/': (context) => LandingPage(),
        '/patientSignIn': (context) =>
            const PatientSignin(), 
   
      },
    );
  }
}
