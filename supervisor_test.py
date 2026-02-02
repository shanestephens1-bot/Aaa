#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
import base64

class SupervisorAPITester:
    def __init__(self, base_url="https://hazard-tracker-18.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.supervisor_token = None
        self.worker_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.supervisor_data = None
        self.worker_data = None
        self.workplace_id = None
        self.take5_id = None

    def log(self, message):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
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

    def test_register_supervisor(self):
        """Test supervisor registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        supervisor_user = {
            "email": f"supervisor{timestamp}@minesite.com",
            "password": "SuperPass123!",
            "full_name": f"Test Supervisor {timestamp}",
            "company": "Test Mining Corp",
            "role": "supervisor"
        }
        
        success, response = self.run_test(
            "Supervisor Registration",
            "POST",
            "auth/register",
            200,
            data=supervisor_user
        )
        
        if success and 'token' in response:
            self.supervisor_token = response['token']
            self.supervisor_data = response.get('user', {})
            self.log(f"   Registered supervisor: {self.supervisor_data.get('email')}")
            return True
        return False

    def test_register_worker(self):
        """Test worker registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        worker_user = {
            "email": f"worker{timestamp}@minesite.com",
            "password": "WorkerPass123!",
            "full_name": f"Test Worker {timestamp}",
            "company": "Test Mining Corp",
            "role": "worker"
        }
        
        success, response = self.run_test(
            "Worker Registration",
            "POST",
            "auth/register",
            200,
            data=worker_user
        )
        
        if success and 'token' in response:
            self.worker_token = response['token']
            self.worker_data = response.get('user', {})
            self.log(f"   Registered worker: {self.worker_data.get('email')}")
            return True
        return False

    def test_supervisor_create_workplace(self):
        """Test supervisor creating workplace with their email"""
        if not self.supervisor_data:
            return False
            
        workplace_data = {
            "name": "Supervisor Test Mine",
            "location": "Perth, WA",
            "supervisor_emails": [self.supervisor_data['email']],
            "description": "Test workplace for supervisor dashboard testing"
        }
        
        success, response = self.run_test(
            "Supervisor Create Workplace",
            "POST",
            "workplaces",
            200,
            data=workplace_data,
            token=self.supervisor_token
        )
        
        if success and 'workplace_id' in response:
            self.workplace_id = response['workplace_id']
            self.log(f"   Created workplace: {response.get('name')}")
            return True
        return False

    def create_test_signature(self):
        """Create a simple base64 encoded signature for testing"""
        return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="

    def test_worker_create_take5(self):
        """Test worker creating Take 5 in supervisor's workplace"""
        if not self.workplace_id:
            return False
            
        take5_data = {
            "workplace_id": self.workplace_id,
            "task_description": "Testing excavator safety protocols",
            "location_detail": "Test Pit, Level 1",
            "hazards": [
                {
                    "description": "Heavy machinery operation",
                    "risk_level": "high",
                    "control_measure": "Certified operator, safety checks completed"
                }
            ],
            "overall_risk_rating": "medium",
            "signature_data": self.create_test_signature(),
            "photo_data": None
        }
        
        success, response = self.run_test(
            "Worker Create Take 5",
            "POST",
            "take5",
            200,
            data=take5_data,
            token=self.worker_token
        )
        
        if success and 'take5_id' in response:
            self.take5_id = response['take5_id']
            self.log(f"   Created Take 5: {response.get('task_description')}")
            return True
        return False

    def test_supervisor_workplaces(self):
        """Test supervisor getting their supervised workplaces"""
        success, response = self.run_test(
            "Supervisor Get Workplaces",
            "GET",
            "supervisor/workplaces",
            200,
            token=self.supervisor_token
        )
        
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} supervised workplaces")
            return True
        return False

    def test_supervisor_employees(self):
        """Test supervisor getting employees who submitted Take 5s"""
        success, response = self.run_test(
            "Supervisor Get Employees",
            "GET",
            "supervisor/employees",
            200,
            token=self.supervisor_token
        )
        
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} employees")
            return True
        return False

    def test_supervisor_overview(self):
        """Test supervisor overview stats"""
        success, response = self.run_test(
            "Supervisor Overview Stats",
            "GET",
            "supervisor/stats/overview",
            200,
            token=self.supervisor_token
        )
        
        if success:
            self.log(f"   Total employees: {response.get('total_employees', 0)}")
            self.log(f"   Total Take 5s: {response.get('total_take5s', 0)}")
            self.log(f"   Today's Take 5s: {response.get('today_take5s', 0)}")
            return True
        return False

    def test_supervisor_live_data(self):
        """Test supervisor live dashboard data"""
        success, response = self.run_test(
            "Supervisor Live Data",
            "GET",
            "supervisor/live",
            200,
            token=self.supervisor_token
        )
        
        if success:
            today_take5s = response.get('today_take5s', [])
            employee_stats = response.get('employee_stats', [])
            self.log(f"   Today's Take 5s: {len(today_take5s)}")
            self.log(f"   Active employees today: {len(employee_stats)}")
            return True
        return False

    def test_employee_stats(self):
        """Test getting specific employee stats"""
        if not self.worker_data:
            return False
            
        worker_id = self.worker_data['user_id']
        success, response = self.run_test(
            "Employee Stats",
            "GET",
            f"supervisor/employee/{worker_id}/stats",
            200,
            token=self.supervisor_token
        )
        
        if success:
            stats = response.get('stats', {})
            self.log(f"   Employee total Take 5s: {stats.get('all_time', 0)}")
            self.log(f"   Today: {stats.get('today', 0)}")
            return True
        return False

    def test_employee_take5s(self):
        """Test getting employee's Take 5s"""
        if not self.worker_data:
            return False
            
        worker_id = self.worker_data['user_id']
        success, response = self.run_test(
            "Employee Take 5s",
            "GET",
            f"supervisor/employee/{worker_id}/take5s?period=all",
            200,
            token=self.supervisor_token
        )
        
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} Take 5s for employee")
            return True
        return False

def main():
    print("=" * 60)
    print("👷‍♂️ SUPERVISOR DASHBOARD API TESTING")
    print("=" * 60)
    
    tester = SupervisorAPITester()
    
    # Test sequence - role-based workflow
    tests = [
        ("Register Supervisor", tester.test_register_supervisor),
        ("Register Worker", tester.test_register_worker),
        ("Supervisor Create Workplace", tester.test_supervisor_create_workplace),
        ("Worker Create Take 5", tester.test_worker_create_take5),
        ("Supervisor Get Workplaces", tester.test_supervisor_workplaces),
        ("Supervisor Get Employees", tester.test_supervisor_employees),
        ("Supervisor Overview Stats", tester.test_supervisor_overview),
        ("Supervisor Live Data", tester.test_supervisor_live_data),
        ("Employee Stats", tester.test_employee_stats),
        ("Employee Take 5s", tester.test_employee_take5s),
    ]
    
    print(f"\n🚀 Running {len(tests)} supervisor API tests...\n")
    
    for test_name, test_func in tests:
        try:
            result = test_func()
            if not result:
                print(f"⚠️  {test_name} failed - continuing with other tests")
        except Exception as e:
            print(f"💥 {test_name} crashed: {str(e)}")
    
    # Results
    print("\n" + "=" * 60)
    print("📊 SUPERVISOR TEST RESULTS")
    print("=" * 60)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "0%")
    
    if tester.tests_passed == tester.tests_run:
        print("\n🎉 All supervisor tests passed!")
        return 0
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} test(s) failed.")
        return 1

if __name__ == "__main__":
    sys.exit(main())