"""
Comprehensive Backend API Tests for Digital Take 5 Safety App
Tests: Auth, Workplaces, Take5 CRUD, Stats, Supervisor endpoints
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://digitake5.preview.emergentagent.com').rstrip('/')

# Test data
TEST_WORKER = {
    "email": f"test_worker_{uuid.uuid4().hex[:8]}@test.com",
    "password": "TestPass123!",
    "full_name": "Test Worker",
    "company": "Test Mining Co",
    "role": "worker"
}

TEST_SUPERVISOR = {
    "email": f"test_supervisor_{uuid.uuid4().hex[:8]}@test.com",
    "password": "TestPass123!",
    "full_name": "Test Supervisor",
    "company": "Test Mining Co",
    "role": "supervisor"
}

# Shared state
class TestState:
    worker_token = None
    supervisor_token = None
    worker_id = None
    supervisor_id = None
    workplace_id = None
    take5_id = None


class TestAPIRoot:
    """Test API root endpoint"""
    
    def test_api_root(self):
        """Test API root returns correct response"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "Digital Take 5" in data["message"]
        print(f"✓ API root: {data}")


class TestAuthentication:
    """Test authentication endpoints"""
    
    def test_register_worker(self):
        """Test worker registration"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json=TEST_WORKER)
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["email"] == TEST_WORKER["email"]
        assert data["user"]["role"] == "worker"
        TestState.worker_token = data["token"]
        TestState.worker_id = data["user"]["user_id"]
        print(f"✓ Worker registered: {data['user']['email']}")
    
    def test_register_supervisor(self):
        """Test supervisor registration"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json=TEST_SUPERVISOR)
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert data["user"]["role"] == "supervisor"
        TestState.supervisor_token = data["token"]
        TestState.supervisor_id = data["user"]["user_id"]
        print(f"✓ Supervisor registered: {data['user']['email']}")
    
    def test_register_duplicate_email(self):
        """Test duplicate email registration fails"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json=TEST_WORKER)
        assert response.status_code == 400
        print("✓ Duplicate email rejected")
    
    def test_login_worker(self):
        """Test worker login"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_WORKER["email"],
            "password": TEST_WORKER["password"]
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert data["user"]["email"] == TEST_WORKER["email"]
        TestState.worker_token = data["token"]
        print(f"✓ Worker login successful")
    
    def test_login_invalid_credentials(self):
        """Test login with invalid credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": TEST_WORKER["email"],
            "password": "wrongpassword"
        })
        assert response.status_code == 401
        print("✓ Invalid credentials rejected")
    
    def test_get_current_user(self):
        """Test get current user profile"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == TEST_WORKER["email"]
        assert "password_hash" not in data
        print(f"✓ Get current user: {data['full_name']}")
    
    def test_update_profile(self):
        """Test profile update"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.put(f"{BASE_URL}/api/auth/profile", 
            headers=headers,
            json={"phone": "0412345678", "emergency_contact": "John Doe"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["phone"] == "0412345678"
        print("✓ Profile updated")


class TestConfigEndpoints:
    """Test configuration endpoints"""
    
    def test_get_ppe_options(self):
        """Test PPE options endpoint"""
        response = requests.get(f"{BASE_URL}/api/config/ppe-options")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        assert any(item["id"] == "hard_hat" for item in data)
        print(f"✓ PPE options: {len(data)} items")
    
    def test_get_hazard_templates_mining(self):
        """Test hazard templates for mining industry"""
        response = requests.get(f"{BASE_URL}/api/config/hazard-templates/mining")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        print(f"✓ Mining hazard templates: {len(data)} items")
    
    def test_get_hazard_templates_construction(self):
        """Test hazard templates for construction industry"""
        response = requests.get(f"{BASE_URL}/api/config/hazard-templates/construction")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Construction hazard templates: {len(data)} items")
    
    def test_get_weather_options(self):
        """Test weather options endpoint"""
        response = requests.get(f"{BASE_URL}/api/config/weather-options")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert "clear" in data
        assert "rain" in data
        print(f"✓ Weather options: {data}")
    
    def test_get_shifts(self):
        """Test shifts endpoint"""
        response = requests.get(f"{BASE_URL}/api/config/shifts")
        assert response.status_code == 200
        data = response.json()
        assert "shifts" in data
        assert "current_shift" in data
        assert data["current_shift"] in ["day", "afternoon", "night"]
        print(f"✓ Shifts: current={data['current_shift']}")


class TestWorkplaces:
    """Test workplace CRUD operations"""
    
    def test_create_workplace(self):
        """Test workplace creation"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        workplace_data = {
            "name": f"TEST_Mine_Site_{uuid.uuid4().hex[:6]}",
            "location": "Kalgoorlie, Western Australia",
            "supervisor_emails": [TEST_SUPERVISOR["email"]],
            "description": "Test mining site",
            "industry_type": "mining",
            "emergency_number": "1800 123 456"
        }
        response = requests.post(f"{BASE_URL}/api/workplaces", headers=headers, json=workplace_data)
        assert response.status_code == 200, f"Create failed: {response.text}"
        data = response.json()
        assert data["name"] == workplace_data["name"]
        assert data["industry_type"] == "mining"
        TestState.workplace_id = data["workplace_id"]
        print(f"✓ Workplace created: {data['name']}")
    
    def test_list_workplaces(self):
        """Test list workplaces"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/workplaces", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Listed {len(data)} workplaces")
    
    def test_get_workplace(self):
        """Test get single workplace"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["workplace_id"] == TestState.workplace_id
        print(f"✓ Got workplace: {data['name']}")
    
    def test_update_workplace(self):
        """Test workplace update"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.put(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}", 
            headers=headers,
            json={"description": "Updated test mining site"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["description"] == "Updated test mining site"
        print("✓ Workplace updated")
    
    def test_get_workplace_not_found(self):
        """Test get non-existent workplace"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/workplaces/nonexistent-id", headers=headers)
        assert response.status_code == 404
        print("✓ Non-existent workplace returns 404")


class TestTake5:
    """Test Take 5 CRUD operations"""
    
    def test_create_take5(self):
        """Test Take 5 creation with full SLAM data"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        take5_data = {
            "workplace_id": TestState.workplace_id,
            "task_description": "TEST_Underground drilling operation",
            "location_detail": "Level 5, Stope 12",
            "hazards": [
                {
                    "description": "Ground instability",
                    "risk_level": "high",
                    "control_measure": "Check ground conditions, install support"
                },
                {
                    "description": "Dust exposure",
                    "risk_level": "medium",
                    "control_measure": "Wear respirator, dust suppression"
                }
            ],
            "overall_risk_rating": "medium",
            "signature_data": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "weather_conditions": ["clear", "hot"],
            "ppe_worn": ["hard_hat", "safety_glasses", "hi_vis", "steel_caps", "gloves"],
            "shift": "day",
            "crew_name": "Alpha Crew",
            "fit_for_work": True,
            "additional_notes": "All team members briefed on hazards"
        }
        response = requests.post(f"{BASE_URL}/api/take5", headers=headers, json=take5_data)
        assert response.status_code == 200, f"Create failed: {response.text}"
        data = response.json()
        assert data["task_description"] == take5_data["task_description"]
        assert data["shift"] == "day"
        assert len(data["hazards"]) == 2
        assert len(data["ppe_worn"]) == 5
        assert data["fit_for_work"] == True
        TestState.take5_id = data["take5_id"]
        print(f"✓ Take 5 created: {data['take5_id']}")
    
    def test_list_all_take5s(self):
        """Test list all Take 5s"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/take5", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Listed {len(data)} Take 5s")
    
    def test_list_my_take5s(self):
        """Test list user's own Take 5s"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/take5/my", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        print(f"✓ Listed {len(data)} of my Take 5s")
    
    def test_get_take5(self):
        """Test get single Take 5"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/take5/{TestState.take5_id}", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["take5_id"] == TestState.take5_id
        assert "hazards" in data
        assert "ppe_worn" in data
        assert "weather_conditions" in data
        print(f"✓ Got Take 5: {data['task_description']}")
    
    def test_filter_take5s_by_shift(self):
        """Test filter Take 5s by shift"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/take5?shift=day", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Filtered by shift: {len(data)} Take 5s")
    
    def test_filter_take5s_by_risk(self):
        """Test filter Take 5s by risk level"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/take5?risk=medium", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Filtered by risk: {len(data)} Take 5s")
    
    def test_get_take5_not_found(self):
        """Test get non-existent Take 5"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/take5/nonexistent-id", headers=headers)
        assert response.status_code == 404
        print("✓ Non-existent Take 5 returns 404")


class TestStats:
    """Test statistics endpoints"""
    
    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/stats/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "total_take5s" in data
        assert "my_take5s" in data
        assert "today_take5s" in data
        assert "workplace_count" in data
        assert "current_shift" in data
        assert "risk_distribution" in data
        print(f"✓ Dashboard stats: {data}")
    
    def test_shift_stats(self):
        """Test shift statistics"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/stats/shifts", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "current_shift" in data
        assert "today" in data
        print(f"✓ Shift stats: current={data['current_shift']}")
    
    def test_trend_stats(self):
        """Test trend statistics"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/stats/trends?days=7", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "days" in data
        assert "data" in data
        print(f"✓ Trend stats: {data['days']} days")
    
    def test_compliance_stats(self):
        """Test compliance statistics"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/stats/compliance", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "unique_workers" in data
        assert "today_submissions" in data
        assert "week_submissions" in data
        assert "avg_ppe_items_worn" in data
        print(f"✓ Compliance stats: {data}")


class TestSupervisorEndpoints:
    """Test supervisor-specific endpoints"""
    
    def test_supervisor_workplaces(self):
        """Test get supervisor's workplaces"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/workplaces", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        # Should include workplace where supervisor email is listed
        print(f"✓ Supervisor workplaces: {len(data)}")
    
    def test_supervisor_employees(self):
        """Test get supervised employees"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/employees", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Supervised employees: {len(data)}")
    
    def test_supervisor_overview(self):
        """Test supervisor overview stats"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/stats/overview", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "workplaces" in data
        assert "total_employees" in data
        assert "total_take5s" in data
        assert "risk_distribution" in data
        print(f"✓ Supervisor overview: {data}")
    
    def test_supervisor_live_data(self):
        """Test supervisor live data"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/live", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "today_take5s" in data
        assert "employee_stats" in data
        assert "current_shift" in data
        print(f"✓ Supervisor live data: {len(data['today_take5s'])} today")
    
    def test_employee_stats(self):
        """Test get employee stats"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/employee/{TestState.worker_id}/stats", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "worker" in data
        assert "stats" in data
        assert "risk_distribution" in data
        print(f"✓ Employee stats: {data['stats']}")
    
    def test_employee_take5s(self):
        """Test get employee Take 5s"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/employee/{TestState.worker_id}/take5s", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Employee Take 5s: {len(data)}")


class TestUnauthorizedAccess:
    """Test unauthorized access handling"""
    
    def test_no_token(self):
        """Test access without token"""
        response = requests.get(f"{BASE_URL}/api/take5")
        assert response.status_code in [401, 403]
        print("✓ No token rejected")
    
    def test_invalid_token(self):
        """Test access with invalid token"""
        headers = {"Authorization": "Bearer invalid-token"}
        response = requests.get(f"{BASE_URL}/api/take5", headers=headers)
        assert response.status_code in [401, 403]
        print("✓ Invalid token rejected")


class TestCleanup:
    """Cleanup test data"""
    
    def test_delete_workplace(self):
        """Test workplace deletion"""
        if TestState.workplace_id:
            headers = {"Authorization": f"Bearer {TestState.worker_token}"}
            response = requests.delete(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}", headers=headers)
            assert response.status_code == 200
            print("✓ Test workplace deleted")
        else:
            pytest.skip("No workplace to delete")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
