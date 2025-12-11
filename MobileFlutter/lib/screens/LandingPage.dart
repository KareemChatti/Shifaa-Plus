
import 'package:flutter/material.dart';


class LandingPage extends StatelessWidget {
  void getStarted() {
  }
  void dashDoctor() {
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SingleChildScrollView(
        child: Column(
          children: [
            Container(
              color: Colors.white,
              padding: EdgeInsets.symmetric(vertical: 80.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  Image.asset('assets/logo.png', height: 100),
                  SizedBox(height: 20),
                   Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 30.0),
                 child:  Text(
                    'We help you find the Doctor you need',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 27.0,
                      fontWeight: FontWeight.bold,
                  color:  Color.fromRGBO(40, 228, 196, 1.0),

                    ),
                  ),
                   ),
                  SizedBox(height: 20),
                  Image.asset('assets/img/doctor-team.png'),
                  SizedBox(height: 30),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 40.0),
                    child: Text(
                      'Connect with healthcare professionals who can provide the care you need, when you need it.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 18.0,
                        color: Colors.grey[700],
                        height: 1.5,
                      ),
                    ),
                  ),
                  SizedBox(height: 50),
                  Column(
                    children: [
                      SizedBox(
                        width: 280,
                        child: ElevatedButton(
                          onPressed: () {
                            Navigator.pushNamed(context, '/patient-signup');
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor:Color.fromRGBO(40, 228, 196, 1.0),
                            padding: EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: Text(
                            'Get Started',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                      SizedBox(height: 16),
                      SizedBox(
                        width: 280,
                        child: ElevatedButton(
                          onPressed: () {
                            Navigator.pushNamed(context, '/patientSignIn');
                          },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.white,
                            padding: EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                              side: BorderSide(color: Color.fromRGBO(40, 228, 196, 1.0), width: 2),
                            ),
                          ),
                          child: Text(
                            'Sign In',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Color.fromRGBO(40, 228, 196, 1.0),

                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            Container(
              padding: EdgeInsets.symmetric(vertical: 80.0, horizontal: 24.0),
              color: Colors.grey[50],
              child: Column(
                children: [
                  Text(
                    'Why Choose Shifaa+',
                    style: TextStyle(
                      fontSize: 28,
                      fontWeight: FontWeight.bold,
                      color: Color.fromRGBO(40, 228, 196, 1.0),
                    ),
                  ),
                  SizedBox(height: 40),
               
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFeatureCard({
    required IconData icon,
    required String title,
    required String description,
  }) {
    return Container(
      width: 300,
      padding: EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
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
        children: [
          Icon(
            icon,
            size: 48,
            color: Color.fromRGBO(40, 228, 196, 1.0),
          ),
          SizedBox(height: 16),
          Text(
            title,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Color.fromRGBO(40, 228, 196, 1.0),
            ),
          ),
          SizedBox(height: 8),
          Text(
            description,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 16,
              color: Colors.grey[600],
              height: 1.5,
            ),
          ),
        ],
      ),
    );
  }
}
