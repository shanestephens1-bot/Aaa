#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import base64

class Take5APITester:
    def __init__(self, base_url="https://hazard-tracker-18.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_data = None
        self.workplace_id = None
        self.take5_id = None

    def log(self, message):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for file uploads
                    headers.pop('Content-Type', None)
                    response = requests.post(url, data=data, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    self.log(f"   Error: {error_detail}")
                except:
                    self.log(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_register_user(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "email": f"testworker{timestamp}@minesite.com",
            "password": "TestPass123!",
            "full_name": f"Test Worker {timestamp}",
            "company": "Test Mining Corp"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_data = response.get('user', {})
            self.log(f"   Registered user: {self.user_data.get('email')}")
            return True
        return False

    def test_login_user(self):
        """Test user login with registered credentials"""
        if not self.user_data:
            self.log("❌ No user data available for login test")
            return False
            
        login_data = {
            "email": self.user_data['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_get_user_profile(self):
        """Test getting current user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_create_workplace(self):
        """Test creating a workplace"""
        workplace_data = {
            "name": "Test Mine Site Alpha",
            "location": "Kalgoorlie, WA",
            "supervisor_emails": ["supervisor@testmine.com", "safety@testmine.com"],
            "description": "Test mining site for safety assessments"
        }
        
        success, response = self.run_test(
            "Create Workplace",
            "POST",
            "workplaces",
            200,
            data=workplace_data
        )
        
        if success and 'workplace_id' in response:
            self.workplace_id = response['workplace_id']
            self.log(f"   Created workplace: {response.get('name')}")
            return True
        return False

    def test_list_workplaces(self):
        """Test listing workplaces"""
        success, response = self.run_test(
            "List Workplaces",
            "GET",
            "workplaces",
            200
        )
        
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} workplaces")
            return True
        return False

    def test_get_workplace(self):
        """Test getting specific workplace"""
        if not self.workplace_id:
            self.log("❌ No workplace ID available")
            return False
            
        success, response = self.run_test(
            "Get Workplace Details",
            "GET",
            f"workplaces/{self.workplace_id}",
            200
        )
        return success

    def test_update_workplace(self):
        """Test updating workplace"""
        if not self.workplace_id:
            self.log("❌ No workplace ID available")
            return False
            
        update_data = {
            "description": "Updated test mining site description"
        }
        
        success, response = self.run_test(
            "Update Workplace",
            "PUT",
            f"workplaces/{self.workplace_id}",
            200,
            data=update_data
        )
        return success

    def create_test_signature(self):
        """Create a simple base64 encoded signature for testing"""
        # Simple 1x1 pixel PNG in base64
        return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="

    def test_create_take5(self):
        """Test creating a Take 5 safety assessment"""
        if not self.workplace_id:
            self.log("❌ No workplace ID available")
            return False
            
        take5_data = {
            "workplace_id": self.workplace_id,
            "task_description": "Operating excavator in Pit 3",
            "location_detail": "Pit 3, Level 2, North Face",
            "hazards": [
                {
                    "description": "Heavy machinery operation",
                    "risk_level": "high",
                    "control_measure": "Certified operator, safety protocols followed"
                },
                {
                    "description": "Unstable ground conditions",
                    "risk_level": "medium", 
                    "control_measure": "Ground inspection completed, barriers in place"
                }
            ],
            "overall_risk_rating": "high",
            "signature_data": self.create_test_signature(),
            "photo_data": None
        }
        
        success, response = self.run_test(
            "Create Take 5",
            "POST",
            "take5",
            200,
            data=take5_data
        )
        
        if success and 'take5_id' in response:
            self.take5_id = response['take5_id']
            self.log(f"   Created Take 5: {response.get('task_description')}")
            return True
        return False

    def test_list_take5s(self):
        """Test listing all Take 5s"""
        success, response = self.run_test(
            "List All Take 5s",
            "GET",
            "take5",
            200
        )
        
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} Take 5s")
            return True
        return False

    def test_list_my_take5s(self):
        """Test listing user's Take 5s"""
        success, response = self.run_test(
            "List My Take 5s",
            "GET",
            "take5/my",
            200
        )
        
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} of my Take 5s")
            return True
        return False

    def test_get_take5_details(self):
        """Test getting specific Take 5 details"""
        if not self.take5_id:
            self.log("❌ No Take 5 ID available")
            return False
            
        success, response = self.run_test(
            "Get Take 5 Details",
            "GET",
            f"take5/{self.take5_id}",
            200
        )
        
        if success:
            self.log(f"   Take 5 task: {response.get('task_description', 'N/A')}")
            return True
        return False

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        success, response = self.run_test(
            "Dashboard Statistics",
            "GET",
            "stats/dashboard",
            200
        )
        
        if success:
            stats = response
            self.log(f"   Total Take 5s: {stats.get('total_take5s', 0)}")
            self.log(f"   My Take 5s: {stats.get('my_take5s', 0)}")
            self.log(f"   Today's Take 5s: {stats.get('today_take5s', 0)}")
            self.log(f"   Workplaces: {stats.get('workplace_count', 0)}")
            return True
        return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        invalid_data = {
            "email": "nonexistent@test.com",
            "password": "wrongpassword"
        }
        
        success, response = self.run_test(
            "Invalid Login (Should Fail)",
            "POST",
            "auth/login",
            401,
            data=invalid_data
        )
        return success

    def test_unauthorized_access(self):
        """Test accessing protected endpoint without token"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Access (Should Fail)",
            "GET",
            "workplaces",
            401
        )
        
        # Restore token
        self.token = original_token
        return success

    def cleanup_test_data(self):
        """Clean up test data"""
        if self.workplace_id:
            self.log("🧹 Cleaning up test workplace...")
            self.run_test(
                "Delete Test Workplace",
                "DELETE",
                f"workplaces/{self.workplace_id}",
                200
            )

def main():
    print("=" * 60)
    print("🛡️  DIGITAL TAKE 5 SAFETY API TESTING")
    print("=" * 60)
    
    tester = Take5APITester()
    
    # Test sequence
    tests = [
        ("Root API", tester.test_root_endpoint),
        ("User Registration", tester.test_register_user),
        ("User Login", tester.test_login_user),
        ("Get User Profile", tester.test_get_user_profile),
        ("Create Workplace", tester.test_create_workplace),
        ("List Workplaces", tester.test_list_workplaces),
        ("Get Workplace", tester.test_get_workplace),
        ("Update Workplace", tester.test_update_workplace),
        ("Create Take 5", tester.test_create_take5),
        ("List All Take 5s", tester.test_list_take5s),
        ("List My Take 5s", tester.test_list_my_take5s),
        ("Get Take 5 Details", tester.test_get_take5_details),
        ("Dashboard Stats", tester.test_dashboard_stats),
        ("Invalid Login", tester.test_invalid_login),
        ("Unauthorized Access", tester.test_unauthorized_access),
    ]
    
    print(f"\n🚀 Running {len(tests)} API tests...\n")
    
    for test_name, test_func in tests:
        try:
            result = test_func()
            if not result:
                print(f"⚠️  {test_name} failed - continuing with other tests")
        except Exception as e:
            print(f"💥 {test_name} crashed: {str(e)}")
    
    # Cleanup
    tester.cleanup_test_data()
    
    # Results
    print("\n" + "=" * 60)
    print("📊 TEST RESULTS")
    print("=" * 60)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "0%")
    
    if tester.tests_passed == tester.tests_run:
        print("\n🎉 All tests passed! API is working correctly.")
        return 0
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} test(s) failed. Check the logs above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())