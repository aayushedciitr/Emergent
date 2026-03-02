#!/usr/bin/env python3
"""
Backend API Test Script for Student Discount App
Testing critical auth endpoints as requested.
"""

import requests
import json
import sys
import uuid

# Backend URL - use internal URL since external might not be accessible from container
BACKEND_URL = "http://localhost:8001/api"

def test_auth_endpoints():
    """Test the critical auth endpoints"""
    print("🧪 Testing Student Discount App Backend APIs")
    print(f"🔗 Backend URL: {BACKEND_URL}")
    print("=" * 50)
    
    results = {
        "register": {"status": "FAIL", "details": ""},
        "login": {"status": "FAIL", "details": ""},
        "discounts": {"status": "FAIL", "details": ""}
    }
    
    # Test user data
    test_user = {
        "email": "e2etest@test.com",
        "password": "test123",
        "name": "E2E Test User"
    }
    
    print("1️⃣ Testing POST /api/auth/register")
    print(f"   Creating user: {test_user['email']}")
    
    try:
        register_response = requests.post(
            f"{BACKEND_URL}/auth/register",
            json=test_user,
            timeout=10
        )
        
        print(f"   Status Code: {register_response.status_code}")
        
        if register_response.status_code == 200:
            register_data = register_response.json()
            if "user" in register_data and "token" in register_data:
                results["register"]["status"] = "PASS"
                results["register"]["details"] = f"User created successfully with token"
                token = register_data["token"]
                print(f"   ✅ Registration successful - Token received")
            else:
                results["register"]["details"] = f"Response missing user or token: {register_data}"
                print(f"   ❌ Invalid response format")
        elif register_response.status_code == 400:
            # User might already exist, try to continue with login
            results["register"]["status"] = "WARN"
            results["register"]["details"] = f"User may already exist: {register_response.text}"
            print(f"   ⚠️  User already exists (will test login)")
            token = None
        else:
            results["register"]["details"] = f"Status {register_response.status_code}: {register_response.text}"
            print(f"   ❌ Unexpected status: {register_response.status_code}")
            token = None
            
    except Exception as e:
        results["register"]["details"] = f"Request failed: {str(e)}"
        print(f"   ❌ Request error: {e}")
        token = None
    
    print()
    print("2️⃣ Testing POST /api/auth/login")
    print(f"   Logging in: {test_user['email']}")
    
    try:
        login_response = requests.post(
            f"{BACKEND_URL}/auth/login",
            json={
                "email": test_user["email"],
                "password": test_user["password"]
            },
            timeout=10
        )
        
        print(f"   Status Code: {login_response.status_code}")
        
        if login_response.status_code == 200:
            login_data = login_response.json()
            if "user" in login_data and "token" in login_data:
                results["login"]["status"] = "PASS"
                results["login"]["details"] = f"Login successful with token"
                token = login_data["token"]
                user_data = login_data["user"]
                print(f"   ✅ Login successful")
                print(f"   User ID: {user_data.get('user_id')}")
                print(f"   Email: {user_data.get('email')}")
                print(f"   Name: {user_data.get('name')}")
            else:
                results["login"]["details"] = f"Response missing user or token: {login_data}"
                print(f"   ❌ Invalid response format")
                token = None
        else:
            results["login"]["details"] = f"Status {login_response.status_code}: {login_response.text}"
            print(f"   ❌ Login failed: {login_response.status_code}")
            token = None
            
    except Exception as e:
        results["login"]["details"] = f"Request failed: {str(e)}"
        print(f"   ❌ Request error: {e}")
        token = None
    
    print()
    print("3️⃣ Testing GET /api/discounts (no auth required)")
    
    try:
        discounts_response = requests.get(
            f"{BACKEND_URL}/discounts",
            timeout=10
        )
        
        print(f"   Status Code: {discounts_response.status_code}")
        
        if discounts_response.status_code == 200:
            discounts_data = discounts_response.json()
            if isinstance(discounts_data, list) and len(discounts_data) > 0:
                results["discounts"]["status"] = "PASS"
                results["discounts"]["details"] = f"Retrieved {len(discounts_data)} discounts"
                print(f"   ✅ Retrieved {len(discounts_data)} discounts")
                
                # Show sample discount
                sample_discount = discounts_data[0]
                print(f"   Sample: {sample_discount.get('brand_name')} - {sample_discount.get('discount_percentage')}% off")
                
                # Count by categories
                categories = {}
                for discount in discounts_data:
                    cat = discount.get('category', 'Unknown')
                    categories[cat] = categories.get(cat, 0) + 1
                
                print(f"   Categories: {dict(categories)}")
            else:
                results["discounts"]["details"] = f"No discounts found or invalid format: {discounts_data}"
                print(f"   ❌ No discounts found")
        else:
            results["discounts"]["details"] = f"Status {discounts_response.status_code}: {discounts_response.text}"
            print(f"   ❌ Failed: {discounts_response.status_code}")
            
    except Exception as e:
        results["discounts"]["details"] = f"Request failed: {str(e)}"
        print(f"   ❌ Request error: {e}")
    
    print()
    print("=" * 50)
    print("📊 SUMMARY:")
    print("=" * 50)
    
    passed = 0
    warned = 0
    failed = 0
    
    for endpoint, result in results.items():
        status = result["status"]
        details = result["details"]
        
        if status == "PASS":
            print(f"✅ {endpoint.upper()}: WORKING - {details}")
            passed += 1
        elif status == "WARN":
            print(f"⚠️  {endpoint.upper()}: WARNING - {details}")
            warned += 1
        else:
            print(f"❌ {endpoint.upper()}: FAILED - {details}")
            failed += 1
    
    print()
    print(f"Results: {passed} passed, {warned} warnings, {failed} failed")
    
    if failed == 0:
        print("🎉 All critical endpoints are working!")
        return True
    else:
        print("🚨 Some endpoints have issues that need attention")
        return False

if __name__ == "__main__":
    success = test_auth_endpoints()
    sys.exit(0 if success else 1)