#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class R2IntegrationTester:
    def __init__(self, base_url="https://kitablar-kesfet.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.r2_public_url = "https://pub-9e8ce1f67b0143da86abd4bd7dc5449d.r2.dev"

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")

    def setup_user(self):
        """Create and login test user"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "email": f"r2_test_{timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"R2 Test User {timestamp}",
            "whatsapp": "+994501234567"
        }
        
        # Register user
        response = requests.post(f"{self.base_url}/api/auth/register", json=user_data)
        if response.status_code == 200:
            self.token = response.json()['access_token']
            self.log_test("User Setup", True)
            return True
        else:
            self.log_test("User Setup", False, f"Registration failed: {response.status_code}")
            return False

    def test_book_upload_with_r2(self):
        """Test book upload and verify R2 URLs"""
        print(f"\n🔍 Testing Book Upload with R2 Integration...")
        
        # Create test files
        mock_pdf_content = b"Mock PDF content for R2 testing"
        mock_image_content = b"Mock image content for R2 testing"
        
        book_data = {
            "title": "R2 Test Kitab",
            "author": "R2 Test Müəllif", 
            "description": "Bu R2 inteqrasiyası test üçün yaradılmış kitabdır",
            "category": "Roman",
            "price": "25.00"
        }
        
        files = {
            'pdf_file': ('r2_test_book.pdf', mock_pdf_content, 'application/pdf'),
            'cover_image': ('r2_test_cover.jpg', mock_image_content, 'image/jpeg')
        }
        
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.post(
                f"{self.base_url}/api/books", 
                data=book_data, 
                files=files, 
                headers=headers
            )
            
            if response.status_code == 200:
                book_data = response.json()
                self.test_book_id = book_data['id']
                
                # Verify R2 URLs are generated
                pdf_url = book_data.get('pdf_file', '')
                cover_url = book_data.get('cover_image', '')
                
                if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                    self.log_test("Book Upload with R2 URLs", True)
                    self.pdf_url = pdf_url
                    self.cover_url = cover_url
                    return True
                else:
                    self.log_test("Book Upload with R2 URLs", False, f"URLs don't start with R2 domain. PDF: {pdf_url}, Cover: {cover_url}")
                    return False
            else:
                self.log_test("Book Upload with R2 URLs", False, f"Upload failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            self.log_test("Book Upload with R2 URLs", False, f"Exception: {str(e)}")
            return False

    def test_r2_file_accessibility(self):
        """Test if uploaded files are accessible via R2 URLs"""
        print(f"\n🔍 Testing R2 File Accessibility...")
        
        if not hasattr(self, 'pdf_url') or not hasattr(self, 'cover_url'):
            self.log_test("R2 File Accessibility", False, "No R2 URLs available")
            return False
        
        # Test PDF accessibility
        try:
            pdf_response = requests.get(self.pdf_url, timeout=10)
            pdf_accessible = pdf_response.status_code == 200
            
            if pdf_accessible:
                self.log_test("PDF File Accessibility", True, f"PDF accessible at {self.pdf_url}")
            else:
                self.log_test("PDF File Accessibility", False, f"PDF not accessible: {pdf_response.status_code}")
        except Exception as e:
            self.log_test("PDF File Accessibility", False, f"PDF access error: {str(e)}")
            pdf_accessible = False
        
        # Test Cover Image accessibility
        try:
            cover_response = requests.get(self.cover_url, timeout=10)
            cover_accessible = cover_response.status_code == 200
            
            if cover_accessible:
                self.log_test("Cover Image Accessibility", True, f"Cover accessible at {self.cover_url}")
            else:
                self.log_test("Cover Image Accessibility", False, f"Cover not accessible: {cover_response.status_code}")
        except Exception as e:
            self.log_test("Cover Image Accessibility", False, f"Cover access error: {str(e)}")
            cover_accessible = False
        
        return pdf_accessible and cover_accessible

    def test_book_retrieval_with_r2_urls(self):
        """Test book retrieval returns correct R2 URLs"""
        print(f"\n🔍 Testing Book Retrieval with R2 URLs...")
        
        if not hasattr(self, 'test_book_id'):
            self.log_test("Book Retrieval with R2 URLs", False, "No test book ID")
            return False
        
        try:
            response = requests.get(f"{self.base_url}/api/books/{self.test_book_id}")
            
            if response.status_code == 200:
                book_data = response.json()
                pdf_url = book_data.get('pdf_file', '')
                cover_url = book_data.get('cover_image', '')
                
                if pdf_url.startswith(self.r2_public_url) and cover_url.startswith(self.r2_public_url):
                    self.log_test("Book Retrieval with R2 URLs", True)
                    return True
                else:
                    self.log_test("Book Retrieval with R2 URLs", False, f"Retrieved URLs don't match R2 domain")
                    return False
            else:
                self.log_test("Book Retrieval with R2 URLs", False, f"Retrieval failed: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Book Retrieval with R2 URLs", False, f"Exception: {str(e)}")
            return False

    def cleanup(self):
        """Clean up test data"""
        if hasattr(self, 'test_book_id') and self.token:
            try:
                headers = {'Authorization': f'Bearer {self.token}'}
                requests.delete(f"{self.base_url}/api/books/{self.test_book_id}", headers=headers)
                print(f"🧹 Cleaned up test book: {self.test_book_id}")
            except:
                pass

    def run_all_tests(self):
        """Run all R2 integration tests"""
        print("🚀 Starting R2 Integration Tests...")
        print("=" * 50)
        
        if not self.setup_user():
            return False
        
        self.test_book_upload_with_r2()
        self.test_r2_file_accessibility()
        self.test_book_retrieval_with_r2_urls()
        
        self.cleanup()
        return True

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 50)
        print("📊 R2 INTEGRATION TEST SUMMARY")
        print("=" * 50)
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = R2IntegrationTester()
    
    try:
        tester.run_all_tests()
        success = tester.print_summary()
        return 0 if success else 1
    except Exception as e:
        print(f"❌ R2 test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())