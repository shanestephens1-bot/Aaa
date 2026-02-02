"""
Backend API Tests for New Features - Digital Take 5 Safety App
Tests: Workplace Join Code System, Employee Profile, Risk Matrix, Dashboard User-Specific Stats
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://digitake5.preview.emergentagent.com').rstrip('/')

# Test data
TEST_SUPERVISOR = {
    "email": f"test_sup_{uuid.uuid4().hex[:8]}@test.com",
    "password": "TestPass123!",
    "full_name": "Test Supervisor",
    "company": "Test Mining Co",
    "role": "supervisor"
}

TEST_WORKER = {
    "email": f"test_worker_{uuid.uuid4().hex[:8]}@test.com",
    "password": "TestPass123!",
    "full_name": "Test Worker",
    "company": "Test Mining Co",
    "role": "worker"
}

TEST_WORKER_2 = {
    "email": f"test_worker2_{uuid.uuid4().hex[:8]}@test.com",
    "password": "TestPass123!",
    "full_name": "Test Worker 2",
    "company": "Test Mining Co",
    "role": "worker"
}

# Shared state
class TestState:
    supervisor_token = None
    worker_token = None
    worker2_token = None
    supervisor_id = None
    worker_id = None
    worker2_id = None
    workplace_id = None
    join_code = None
    take5_id = None


class TestSetup:
    """Setup test users"""
    
    def test_register_supervisor(self):
        """Register supervisor user"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json=TEST_SUPERVISOR)
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert data["user"]["role"] == "supervisor"
        TestState.supervisor_token = data["token"]
        TestState.supervisor_id = data["user"]["user_id"]
        print(f"✓ Supervisor registered: {data['user']['email']}")
    
    def test_register_worker(self):
        """Register worker user"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json=TEST_WORKER)
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert data["user"]["role"] == "worker"
        TestState.worker_token = data["token"]
        TestState.worker_id = data["user"]["user_id"]
        print(f"✓ Worker registered: {data['user']['email']}")
    
    def test_register_worker_2(self):
        """Register second worker user"""
        response = requests.post(f"{BASE_URL}/api/auth/register", json=TEST_WORKER_2)
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        TestState.worker2_token = data["token"]
        TestState.worker2_id = data["user"]["user_id"]
        print(f"✓ Worker 2 registered: {data['user']['email']}")


class TestWorkplaceJoinCodeSystem:
    """Test Workplace Join Code System"""
    
    def test_create_workplace_with_join_code(self):
        """Test that creating a workplace generates a join code"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        workplace_data = {
            "name": f"TEST_Mine_Site_{uuid.uuid4().hex[:6]}",
            "location": "Kalgoorlie, Western Australia",
            "supervisor_emails": [TEST_SUPERVISOR["email"]],
            "description": "Test mining site for join code testing",
            "industry_type": "mining",
            "emergency_number": "1800 123 456"
        }
        response = requests.post(f"{BASE_URL}/api/workplaces", headers=headers, json=workplace_data)
        assert response.status_code == 200, f"Create failed: {response.text}"
        data = response.json()
        
        # Verify join code is generated
        assert "join_code" in data, "Join code not generated"
        assert len(data["join_code"]) == 6, f"Join code should be 6 characters, got {len(data['join_code'])}"
        assert data["join_code"].isalnum(), "Join code should be alphanumeric"
        
        TestState.workplace_id = data["workplace_id"]
        TestState.join_code = data["join_code"]
        print(f"✓ Workplace created with join code: {data['join_code']}")
    
    def test_supervisor_sees_join_code_in_workplaces(self):
        """Test that supervisor can see join codes in their workplaces"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/workplaces", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Find our test workplace
        test_wp = next((wp for wp in data if wp["workplace_id"] == TestState.workplace_id), None)
        assert test_wp is not None, "Test workplace not found in supervisor workplaces"
        assert "join_code" in test_wp, "Join code not visible to supervisor"
        assert test_wp["join_code"] == TestState.join_code
        print(f"✓ Supervisor can see join code: {test_wp['join_code']}")
    
    def test_worker_join_workplace_with_code(self):
        """Test worker can join workplace using join code"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.post(f"{BASE_URL}/api/workplaces/join", 
            headers=headers, 
            json={"join_code": TestState.join_code}
        )
        assert response.status_code == 200, f"Join failed: {response.text}"
        data = response.json()
        assert "message" in data
        assert "Successfully joined" in data["message"]
        assert "workplace" in data
        print(f"✓ Worker joined workplace: {data['message']}")
    
    def test_worker_cannot_join_same_workplace_twice(self):
        """Test worker cannot join the same workplace twice"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.post(f"{BASE_URL}/api/workplaces/join", 
            headers=headers, 
            json={"join_code": TestState.join_code}
        )
        assert response.status_code == 400, "Should reject duplicate join"
        data = response.json()
        assert "already joined" in data["detail"].lower()
        print("✓ Duplicate join rejected")
    
    def test_invalid_join_code_rejected(self):
        """Test invalid join code is rejected"""
        headers = {"Authorization": f"Bearer {TestState.worker2_token}"}
        response = requests.post(f"{BASE_URL}/api/workplaces/join", 
            headers=headers, 
            json={"join_code": "INVALID"}
        )
        assert response.status_code == 404, "Should reject invalid code"
        print("✓ Invalid join code rejected")
    
    def test_worker_sees_joined_workplaces(self):
        """Test worker can see workplaces they've joined"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/workplaces/my", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1, "Worker should see at least one joined workplace"
        
        # Verify our test workplace is in the list
        test_wp = next((wp for wp in data if wp["workplace_id"] == TestState.workplace_id), None)
        assert test_wp is not None, "Test workplace not in worker's joined workplaces"
        print(f"✓ Worker sees {len(data)} joined workplaces")
    
    def test_regenerate_join_code(self):
        """Test supervisor can regenerate join code"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        old_code = TestState.join_code
        
        response = requests.post(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}/regenerate-code", 
            headers=headers
        )
        assert response.status_code == 200, f"Regenerate failed: {response.text}"
        data = response.json()
        assert "join_code" in data
        assert len(data["join_code"]) == 6
        assert data["join_code"] != old_code, "New code should be different"
        
        TestState.join_code = data["join_code"]
        print(f"✓ Join code regenerated: {old_code} -> {data['join_code']}")
    
    def test_worker_cannot_regenerate_code(self):
        """Test worker cannot regenerate join code"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.post(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}/regenerate-code", 
            headers=headers
        )
        assert response.status_code == 403, "Worker should not be able to regenerate code"
        print("✓ Worker cannot regenerate join code")
    
    def test_worker_can_leave_workplace(self):
        """Test worker can leave a workplace"""
        # First, have worker2 join
        headers = {"Authorization": f"Bearer {TestState.worker2_token}"}
        response = requests.post(f"{BASE_URL}/api/workplaces/join", 
            headers=headers, 
            json={"join_code": TestState.join_code}
        )
        assert response.status_code == 200
        
        # Now leave
        response = requests.post(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}/leave", 
            headers=headers
        )
        assert response.status_code == 200
        data = response.json()
        assert "Successfully left" in data["message"]
        print("✓ Worker can leave workplace")


class TestTake5WithJoinedWorkplace:
    """Test Take 5 submission requires joined workplace"""
    
    def test_worker_can_submit_take5_to_joined_workplace(self):
        """Test worker can submit Take 5 to a workplace they've joined"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        take5_data = {
            "workplace_id": TestState.workplace_id,
            "task_description": "TEST_Underground drilling operation",
            "location_detail": "Level 5, Stope 12",
            "hazards": [
                {
                    "description": "Ground instability",
                    "risk_level": "high",
                    "control_measure": "Check ground conditions"
                }
            ],
            "overall_risk_rating": "medium",
            "signature_data": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
            "weather_conditions": ["clear"],
            "ppe_worn": ["hard_hat", "safety_glasses"],
            "shift": "day",
            "fit_for_work": True
        }
        response = requests.post(f"{BASE_URL}/api/take5", headers=headers, json=take5_data)
        assert response.status_code == 200, f"Take 5 creation failed: {response.text}"
        data = response.json()
        TestState.take5_id = data["take5_id"]
        print(f"✓ Take 5 submitted to joined workplace: {data['take5_id']}")
    
    def test_worker_cannot_submit_take5_to_unjoined_workplace(self):
        """Test worker cannot submit Take 5 to a workplace they haven't joined"""
        # Worker2 has left the workplace, so they shouldn't be able to submit
        headers = {"Authorization": f"Bearer {TestState.worker2_token}"}
        take5_data = {
            "workplace_id": TestState.workplace_id,
            "task_description": "TEST_Should fail",
            "location_detail": "Test location",
            "hazards": [{"description": "Test", "risk_level": "low", "control_measure": "Test"}],
            "overall_risk_rating": "low",
            "signature_data": "data:image/png;base64,test",
            "ppe_worn": ["hard_hat"],
            "fit_for_work": True
        }
        response = requests.post(f"{BASE_URL}/api/take5", headers=headers, json=take5_data)
        assert response.status_code == 403, f"Should reject Take 5 to unjoined workplace, got {response.status_code}"
        print("✓ Take 5 to unjoined workplace rejected")


class TestEmployeeProfile:
    """Test Employee Profile endpoints"""
    
    def test_supervisor_can_get_employee_stats(self):
        """Test supervisor can get employee stats"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/employee/{TestState.worker_id}/stats", headers=headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        # Verify stats structure
        assert "employee" in data, "Employee info missing"
        assert "today" in data, "Today count missing"
        assert "week" in data, "Week count missing"
        assert "month" in data, "Month count missing"
        assert "total" in data, "Total count missing"
        assert "risk_distribution" in data, "Risk distribution missing"
        
        # Verify employee info
        assert data["employee"]["user_id"] == TestState.worker_id
        assert data["employee"]["full_name"] == TEST_WORKER["full_name"]
        
        print(f"✓ Employee stats: today={data['today']}, week={data['week']}, month={data['month']}, total={data['total']}")
    
    def test_supervisor_can_get_employee_take5s(self):
        """Test supervisor can get employee's Take 5 history"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/supervisor/employee/{TestState.worker_id}/take5s", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) >= 1, "Should have at least one Take 5"
        print(f"✓ Employee Take 5 history: {len(data)} records")
    
    def test_employee_stats_by_period(self):
        """Test employee Take 5s filtered by period"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        
        # Test different periods
        for period in ["today", "week", "month"]:
            response = requests.get(f"{BASE_URL}/api/supervisor/employee/{TestState.worker_id}/take5s?period={period}", headers=headers)
            assert response.status_code == 200, f"Failed for period {period}"
            data = response.json()
            assert isinstance(data, list)
            print(f"✓ Employee Take 5s for {period}: {len(data)} records")


class TestRiskMatrix:
    """Test Risk Matrix endpoint"""
    
    def test_get_risk_matrix(self):
        """Test risk matrix endpoint returns correct structure"""
        response = requests.get(f"{BASE_URL}/api/config/risk-matrix")
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        
        # Verify structure
        assert "likelihood" in data, "Likelihood missing"
        assert "consequence" in data, "Consequence missing"
        assert "matrix" in data, "Matrix missing"
        assert "risk_levels" in data, "Risk levels missing"
        
        # Verify 5x5 matrix
        assert len(data["likelihood"]) == 5, "Should have 5 likelihood levels"
        assert len(data["consequence"]) == 5, "Should have 5 consequence levels"
        assert len(data["matrix"]) == 5, "Matrix should have 5 rows"
        for row in data["matrix"]:
            assert len(row) == 5, "Each matrix row should have 5 columns"
        
        # Verify risk levels
        assert "low" in data["risk_levels"]
        assert "medium" in data["risk_levels"]
        assert "high" in data["risk_levels"]
        assert "extreme" in data["risk_levels"]
        
        # Verify colors
        for level, info in data["risk_levels"].items():
            assert "color" in info, f"Color missing for {level}"
            assert "action" in info, f"Action missing for {level}"
        
        print(f"✓ Risk matrix: 5x5 with {len(data['risk_levels'])} risk levels")
        print(f"  Likelihood levels: {[l['label'] for l in data['likelihood']]}")
        print(f"  Consequence levels: {[c['label'] for c in data['consequence']]}")


class TestDashboardUserSpecificStats:
    """Test Dashboard shows user-specific stats only"""
    
    def test_dashboard_stats_are_user_specific(self):
        """Test dashboard stats show only user's own data"""
        headers = {"Authorization": f"Bearer {TestState.worker_token}"}
        response = requests.get(f"{BASE_URL}/api/stats/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # Verify user-specific fields exist
        assert "my_take5s" in data, "my_take5s field missing"
        assert "my_today" in data, "my_today field missing"
        assert "my_week" in data, "my_week field missing"
        assert "workplace_count" in data, "workplace_count field missing"
        assert "risk_distribution" in data, "risk_distribution field missing"
        
        # Verify counts are reasonable (at least 1 since we created one)
        assert data["my_take5s"] >= 1, "Should have at least 1 Take 5"
        
        print(f"✓ Dashboard stats: my_take5s={data['my_take5s']}, my_today={data['my_today']}, my_week={data['my_week']}")
    
    def test_new_user_has_zero_stats(self):
        """Test new user starts with zero stats"""
        # Register a brand new user
        new_user = {
            "email": f"test_new_{uuid.uuid4().hex[:8]}@test.com",
            "password": "TestPass123!",
            "full_name": "Brand New User",
            "role": "worker"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=new_user)
        assert response.status_code == 200
        new_token = response.json()["token"]
        
        # Check dashboard stats
        headers = {"Authorization": f"Bearer {new_token}"}
        response = requests.get(f"{BASE_URL}/api/stats/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()
        
        # New user should have 0 Take 5s
        assert data["my_take5s"] == 0, f"New user should have 0 Take 5s, got {data['my_take5s']}"
        assert data["my_today"] == 0, f"New user should have 0 today, got {data['my_today']}"
        assert data["my_week"] == 0, f"New user should have 0 this week, got {data['my_week']}"
        
        print(f"✓ New user has zero stats: my_take5s={data['my_take5s']}, my_today={data['my_today']}")


class TestWorkplaceMembers:
    """Test workplace members endpoint"""
    
    def test_get_workplace_members(self):
        """Test supervisor can get workplace members"""
        headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
        response = requests.get(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}/members", headers=headers)
        assert response.status_code == 200, f"Failed: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        
        # Should include the worker who joined
        member_ids = [m["user_id"] for m in data]
        assert TestState.worker_id in member_ids, "Worker should be in members list"
        
        print(f"✓ Workplace has {len(data)} members")


class TestCleanup:
    """Cleanup test data"""
    
    def test_delete_workplace(self):
        """Delete test workplace"""
        if TestState.workplace_id:
            headers = {"Authorization": f"Bearer {TestState.supervisor_token}"}
            response = requests.delete(f"{BASE_URL}/api/workplaces/{TestState.workplace_id}", headers=headers)
            assert response.status_code == 200
            print("✓ Test workplace deleted")
        else:
            pytest.skip("No workplace to delete")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
