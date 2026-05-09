<?php
  header("Access-Control-Allow-Origin: *");
  header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
  header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");

  if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
      http_response_code(200);
      exit();
  }

  require_once __DIR__ . "/functions.php";
  require __DIR__ . "/vendor/autoload.php";

  // PSR-4 Autoloader
  spl_autoload_register(function ($class) {
      $prefix = 'App\\';
      $base_dir = __DIR__ . '/src/';
      $len = strlen($prefix);
      if (strncmp($prefix, $class, $len) !== 0) return;
      $relative_class = substr($class, $len);
      $file = $base_dir . str_replace('\\', '/', $relative_class) . '.php';
      if (file_exists($file)) require $file;
  });

  use App\Models\Connection;
  use App\Models\Auth;
  use App\Models\User;
  use App\Models\Course;
  use App\Models\Enrollment;
  use App\Models\Report;
  use App\Controllers\AuthController;
  use App\Controllers\CourseController;
  use App\Controllers\UserController;
  use App\Controllers\EnrollmentController;
  use App\Controllers\ReportController;

  // Bootstrapping
  $env = Dotenv\Dotenv::createImmutable(__DIR__ ."/src/Config/");
  $env->load();
  require_once __DIR__ . "/src/Config/config.php";

  $db = new Connection();
  $pdo = $db->connect();

  // Initialize Models
  $authModel = new Auth($pdo);
  $userModel = new User($pdo);
  $courseModel = new Course($pdo);
  $enrollmentModel = new Enrollment($pdo);
  $reportModel = new Report($pdo);
  $taskModel = new App\Models\Task($pdo);
  $assignmentModel = new App\Models\Assignment($pdo);

  // Initialize Controllers
  $authController = new AuthController($authModel);
  $courseController = new CourseController($courseModel);
  $userController = new UserController($userModel);
  $enrollmentController = new EnrollmentController($enrollmentModel);
  $reportController = new ReportController($reportModel);
  $taskController = new App\Controllers\TaskController($taskModel);
  $assignmentController = new App\Controllers\AssignmentController($assignmentModel);

  $param = explode("/", $_GET['params']);
  
  // Handle /api/ prefix if present
  if (isset($param[0]) && $param[0] === 'api') {
      array_shift($param);
  }

  $dt = json_decode(file_get_contents("php://input"));
  if (!$dt) {
      $dt = (object)$_POST;
  }

  // Security Helpers
  function getAuthenticatedUser($auth) {
      $headers = getallheaders();
      $authHeader = isset($headers['Authorization']) ? $headers['Authorization'] : (isset($headers['authorization']) ? $headers['authorization'] : null);
      if ($authHeader && preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
          return $auth->validateToken($matches[1]);
      }
      return null;
  }

  function isAdmin($u) {
      return $u && isset($u['role_id']) && (int)$u['role_id'] === 1;
  }

  function isInstructorOrAdmin($u) {
      return $u && isset($u['role_id']) && in_array((int)$u['role_id'], [1, 2], true);
  }

  // Router
  switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        switch ($param[0]) {
            case 'users':
                if ($param[1] == 'profile') {
                    $u = getAuthenticatedUser($authModel);
                    if ($u) echo json_encode($userController->getProfile($u['id']));
                    else http_response_code(401);
                }
                break;
            case 'courses':
                $u = getAuthenticatedUser($authModel);
                echo json_encode($courseController->getCourses($param, $u));
                break;
            case 'enrollments':
                if (isset($param[1]) && $param[1] == 'student' && isset($param[2])) {
                    echo json_encode($enrollmentController->getEnrolledCourses($param[2]));
                } else {
                    echo json_encode($enrollmentController->handleGet($param, $dt));
                }
                break;
            case 'progress':
                if ($param[1] == 'student' && isset($param[2])) {
                    echo json_encode($enrollmentController->getStudentProgress($param[2]));
                }
                break;
            case 'tasks':
                $u = getAuthenticatedUser($authModel);
                echo json_encode($taskController->handle($param, $dt, 'GET', $u));
                break;
            case 'assignments':
                $u = getAuthenticatedUser($authModel);
                echo json_encode($assignmentController->handle($param, $dt, 'GET', $u));
                break;
            case 'admin':
                $u = getAuthenticatedUser($authModel);
                if (isInstructorOrAdmin($u)) {
                    if ($param[1] == 'courses') echo json_encode($courseController->getAdminCourses($u));
                    elseif ($param[1] == 'users') echo json_encode($userController->getAllUsers($u));
                } else http_response_code(403);
                break;
            case 'reports':
                $u = getAuthenticatedUser($authModel);
                if (isInstructorOrAdmin($u)) {
                    echo json_encode($reportController->getReports($param, $u));
                } else http_response_code(403);
                break;
            default:
                http_response_code(404);
                break;
        }
        break;

    case 'POST':
      switch ($param[0]) {
        case 'auth':
            echo json_encode($authController->handle($param, $dt));
            break;
        case 'courses':
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($courseController->createCourse($dt, $u));
            } else http_response_code(403);
            break;
        case 'admin':
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                if ($param[1] == 'users') {
                    // Reuse registration logic for adding users
                    echo json_encode($authController->handle(['auth', 'register'], $dt));
                } else {
                    http_response_code(404);
                }
            } else {
                http_response_code(403);
            }
            break;
        case 'enrollments':
            $u = getAuthenticatedUser($authModel);
            if ($u) echo json_encode($enrollmentController->enroll($dt));
            else http_response_code(401);
            break;
        case 'tasks':
            $u = getAuthenticatedUser($authModel);
            echo json_encode($taskController->handle($param, $dt, 'POST', $u));
            break;
        case 'assignments':
            $u = getAuthenticatedUser($authModel);
            if (isset($param[1])) {
                if ($param[1] === 'submit') {
                    if ($u) {
                        echo json_encode($assignmentController->handle($param, $dt, 'POST', $u));
                    } else {
                        http_response_code(401);
                    }
                } elseif ($param[1] === 'pending-submissions') {
                    if (isInstructorOrAdmin($u)) {
                        echo json_encode($assignmentController->handle($param, $dt, 'GET', $u));
                    } else {
                        http_response_code(403);
                    }
                } elseif ($param[1] === 'grade') {
                    if (isInstructorOrAdmin($u)) {
                        echo json_encode($assignmentController->handle($param, $dt, 'POST', $u));
                    } else {
                        http_response_code(403);
                    }
                } else {
                    // Regular assignment GET (single id)
                    echo json_encode($assignmentController->handle($param, $dt, 'GET', $u));
                }
            } elseif (isInstructorOrAdmin($u)) {
                // Regular assignment list or create
                $method = $_SERVER['REQUEST_METHOD'];
                echo json_encode($assignmentController->handle($param, $dt, $method, $u));
            } else {
                // Student assignment list
                echo json_encode($assignmentController->handle($param, $dt, 'GET', $u));
            }
            break;
        default:
          http_response_code(404);
          break;
      }
    break;

    case 'PUT':
        if ($param[0] == 'users' && $param[1] == 'profile') {
            $u = getAuthenticatedUser($authModel);
            if ($u) echo json_encode($userController->updateProfile($u['id'], $dt));
            else http_response_code(401);
        } elseif ($param[0] == 'admin' && $param[1] == 'users' && isset($param[2])) {
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($userController->adminUpdateUser($param[2], $dt, $u));
            } else {
                http_response_code(403);
            }
        } elseif ($param[0] == 'courses' && isset($param[1])) {
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($courseController->updateCourse($param[1], $dt, $u));
            } else {
                http_response_code(403);
            }
        } elseif ($param[0] == 'tasks' && isset($param[1])) {
            $u = getAuthenticatedUser($authModel);
            echo json_encode($taskController->handle($param, $dt, 'PUT', $u));
        } elseif ($param[0] == 'assignments') {
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($assignmentController->handle($param, $dt, 'PUT', $u));
            } else {
                http_response_code(403);
            }
        } else http_response_code(404);
        break;

    case 'DELETE':
        if ($param[0] == 'courses' && isset($param[1])) {
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($courseController->deleteCourse($param[1], $u));
            } else {
                http_response_code(403);
            }
        } elseif ($param[0] == 'admin' && $param[1] == 'users' && isset($param[2])) {
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($userController->deleteUser($param[2], $u));
            } else {
                http_response_code(403);
            }
        } elseif ($param[0] == 'tasks' && isset($param[1])) {
            $u = getAuthenticatedUser($authModel);
            echo json_encode($taskController->handle($param, $dt, 'DELETE', $u));
        } elseif ($param[0] == 'assignments' && isset($param[1])) {
            $u = getAuthenticatedUser($authModel);
            if (isInstructorOrAdmin($u)) {
                echo json_encode($assignmentController->handle($param, $dt, 'DELETE', $u));
            } else {
                http_response_code(403);
            }
        } else {
            http_response_code(404);
        }
        break;

    default:
      http_response_code(405);
      break;
  }
