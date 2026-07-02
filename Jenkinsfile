pipeline {
    agent any

    parameters {
    choice(
        name: 'K6_SCENARIO',
        choices: ['validation', 'endurance_100', 'endurance_500', 'spike_1000'],
        description: 'Select the K6 endurance test scenario to execute'
    )
}

    environment {
        REPO_URL = 'https://github.com/aminesellami10/BeforeItGoes.git'
        BRANCH = 'main'
        REPO_DIR = 'repo'

        DOCKERHUB_USER = 'aminesellamii'
        BACKEND_IMAGE = 'beforeitgoes-backend'
        FRONT_IMAGE = 'beforeitgoes-front'
        ADMIN_IMAGE = 'beforeitgoes-admin'
        IMAGE_TAG = "v1.0.${BUILD_NUMBER}"

        K8S_NAMESPACE = 'beforeitgoes'
        WORKER_IP = '192.168.1.26'
        FRONTEND_NODEPORT = '30080'
        ADMIN_NODEPORT = '30081'
        BACKEND_NODEPORT = '30089'
    }

    stages {
        stage('Clean Workspace') {
            steps {
                sh '''
                    rm -rf ${REPO_DIR}
                '''
            }
        }

        stage('Sparse Checkout') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'github-beforeitgoes-token-v2',
                    usernameVariable: 'GIT_USERNAME',
                    passwordVariable: 'GIT_TOKEN'
                )]) {
                    sh '''
                        set -e

                        git clone --depth 1 --single-branch --branch ${BRANCH} --filter=blob:none --sparse https://${GIT_USERNAME}:${GIT_TOKEN}@github.com/aminesellami10/BeforeItGoes.git ${REPO_DIR}

                        cd ${REPO_DIR}

                        git sparse-checkout set --no-cone backend frontend k8s k6 Jenkinsfile docker-compose.yml

                        git log --oneline -1
                        du -sh .
                        ls -l
                        ls -l k8s
                        ls -l k6
                    '''
                }
            }
        }

        stage('Environment Check') {
            steps {
                sh '''
                    java -version
                    mvn -version
                    node -v
                    npm -v
                    docker --version
                    docker compose version
                    kubectl get nodes
                '''
            }
        }

        stage('Create SonarQube Configuration') {
            steps {
                dir("${REPO_DIR}") {
                    sh '''
                        cat > sonar-project.properties << 'EOF'
sonar.projectKey=beforeitgoes
sonar.projectName=BeforeItGoes
sonar.projectVersion=1.0

sonar.sourceEncoding=UTF-8

sonar.sources=backend/src/main/java,frontend/projects/front/src,frontend/projects/admin/src

sonar.exclusions=**/node_modules/**,**/dist/**,**/target/**,**/*.spec.ts,**/coverage/**,**/*.min.js,frontend/projects/admin/src/sneat-1.0.0/**,frontend/projects/front/src/beforeitgoes-template/**,frontend/beforeitgoes-trust-flow-main/**

sonar.java.binaries=backend/target/classes
sonar.coverage.exclusions=**/*.spec.ts,**/*Test.java,**/*Tests.java
EOF

                        echo "Generated sonar-project.properties:"
                        cat sonar-project.properties
                    '''
                }
            }
        }

        stage('Build Backend Spring Boot') {
            steps {
                dir("${REPO_DIR}/backend") {
                    sh 'mvn clean package -DskipTests'
                }
            }
        }

        stage('Spring Boot Unit Tests') {
            steps {
                dir("${REPO_DIR}/backend") {
                    sh 'mvn test'
                }
            }
        }

        stage('Install Frontend Dependencies') {
            steps {
                dir("${REPO_DIR}/frontend") {
                    sh 'npm install'
                }
            }
        }

        stage('Angular Unit Tests') {
            steps {
                dir("${REPO_DIR}/frontend") {
                    sh '''
                        npx playwright install chromium
                        npx ng test front --watch=false --browsers=chromium
                        npx ng test admin --watch=false --browsers=chromium
                    '''
                }
            }
        }

        stage('Build Angular Front') {
            steps {
                dir("${REPO_DIR}/frontend") {
                    sh 'npx ng build front'
                }
            }
        }

        stage('Build Angular Admin') {
            steps {
                dir("${REPO_DIR}/frontend") {
                    sh 'npx ng build admin --base-href=/admin/'
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                dir("${REPO_DIR}") {
                    withSonarQubeEnv('SonarQube') {
                        withCredentials([string(
                            credentialsId: 'sonar-token',
                            variable: 'SQ_TOKEN'
                        )]) {
                            script {
                                def scannerHome = tool 'SonarScanner'

                                withEnv(["SCANNER_HOME=${scannerHome}"]) {
                                    sh '''
                                        if [ -z "$SQ_TOKEN" ]; then
                                            echo "ERROR: SQ_TOKEN is empty. Check Jenkins credential ID sonar-token."
                                            exit 1
                                        fi

                                        "$SCANNER_HOME/bin/sonar-scanner" \
                                        -Dsonar.host.url="http://192.168.1.24:9000" \
                                        -Dsonar.login="$SQ_TOKEN"
                                    '''
                                }
                            }
                        }
                    }
                }
            }
        }

        stage('Docker Login') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-beforeitgoes-v2',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
                    sh '''
                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                    '''
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                dir("${REPO_DIR}") {
                    sh '''
                        docker build -t ${DOCKERHUB_USER}/${BACKEND_IMAGE}:${IMAGE_TAG} -f backend/Dockerfile backend
                        docker build -t ${DOCKERHUB_USER}/${FRONT_IMAGE}:${IMAGE_TAG} -f frontend/Dockerfile.front frontend
                        docker build -t ${DOCKERHUB_USER}/${ADMIN_IMAGE}:${IMAGE_TAG} -f frontend/Dockerfile.admin frontend
                    '''
                }
            }
        }

        stage('Push Docker Images') {
            steps {
                sh '''
                    docker push ${DOCKERHUB_USER}/${BACKEND_IMAGE}:${IMAGE_TAG}
                    docker push ${DOCKERHUB_USER}/${FRONT_IMAGE}:${IMAGE_TAG}
                    docker push ${DOCKERHUB_USER}/${ADMIN_IMAGE}:${IMAGE_TAG}
                '''
            }
        }

        stage('Deploy Kubernetes') {
            steps {
                dir("${REPO_DIR}") {
                    sh '''
                        set -e

                        echo "Replacing Kubernetes image placeholders with tag: ${IMAGE_TAG}"

                        sed -i "s|IMAGE_TAG_PLACEHOLDER|${IMAGE_TAG}|g" k8s/backend.yaml
                        sed -i "s|IMAGE_TAG_PLACEHOLDER|${IMAGE_TAG}|g" k8s/frontend.yaml
                        sed -i "s|IMAGE_TAG_PLACEHOLDER|${IMAGE_TAG}|g" k8s/admin.yaml

                        echo "Images used for deployment:"
                        grep -R "image:" k8s/

                        echo "Applying Kubernetes manifests..."

                        kubectl apply -f k8s/namespace.yaml
                        kubectl apply -f k8s/mysql-pv.yaml
                        kubectl apply -f k8s/mysql.yaml
                        kubectl apply -f k8s/backend.yaml
                        kubectl apply -f k8s/springboot-service.yaml
                        kubectl apply -f k8s/frontend.yaml
                        kubectl apply -f k8s/admin.yaml
                    '''
                }
            }
        }

        stage('Verify Kubernetes Deployment') {
            steps {
                sh '''
                    set -e

                    echo "Verifying Kubernetes deployments..."

                    kubectl rollout status deployment/mysql -n ${K8S_NAMESPACE} --timeout=180s
                    kubectl rollout status deployment/backend -n ${K8S_NAMESPACE} --timeout=180s
                    kubectl rollout status deployment/frontend -n ${K8S_NAMESPACE} --timeout=180s
                    kubectl rollout status deployment/admin -n ${K8S_NAMESPACE} --timeout=180s

                    echo "Current Kubernetes resources:"
                    kubectl get pods -n ${K8S_NAMESPACE}
                    kubectl get svc -n ${K8S_NAMESPACE}
                    kubectl get pvc -n ${K8S_NAMESPACE}
                    kubectl get pv
                '''
            }
        }

        stage('Smoke Tests') {
            steps {
                sh '''
                    set -e

                    echo "Testing frontend..."
                    curl -f -I http://${WORKER_IP}:${FRONTEND_NODEPORT}

                    echo "Testing admin..."
                    curl -f -I http://${WORKER_IP}:${ADMIN_NODEPORT}

                    echo "Testing backend with retries..."

                    BACKEND_STATUS="000"

                    for i in 1 2 3 4 5 6 7 8 9 10
                    do
                        BACKEND_STATUS=$(curl -s -o /tmp/backend_response.txt -w "%{http_code}" http://${WORKER_IP}:${BACKEND_NODEPORT}/backend/api/offers || true)

                        echo "Attempt $i - Backend HTTP status: ${BACKEND_STATUS}"

                        if [ "$BACKEND_STATUS" = "200" ] || [ "$BACKEND_STATUS" = "401" ] || [ "$BACKEND_STATUS" = "403" ]; then
                            echo "Backend smoke test passed. Backend is reachable."
                            cat /tmp/backend_response.txt || true
                            exit 0
                        fi

                        echo "Backend not ready yet. Waiting 10 seconds..."
                        sleep 10
                    done

                    echo "Backend smoke test failed after retries. Last status: ${BACKEND_STATUS}"
                    echo "Backend response:"
                    cat /tmp/backend_response.txt || true

                    echo "Debug Kubernetes backend:"
                    kubectl get pods -n ${K8S_NAMESPACE}
                    kubectl get svc -n ${K8S_NAMESPACE}
                    kubectl logs deployment/backend -n ${K8S_NAMESPACE} --tail=80 || true

                    exit 1
                '''
            }
        }

        stage('Endurance Tests - K6') {
    steps {
        dir("${REPO_DIR}") {
            sh '''
                set -e

                echo "Running K6 test inside Kubernetes..."
                K6_SELECTED="${K6_SCENARIO:-validation}"
                echo "Selected K6 scenario: ${K6_SELECTED}"
                kubectl delete job k6-load-test -n ${K8S_NAMESPACE} --ignore-not-found=true
                kubectl delete configmap k6-load-test-script -n ${K8S_NAMESPACE} --ignore-not-found=true

                kubectl create configmap k6-load-test-script \
                    --from-file=load-test.js=k6/load-test.js \
                    -n ${K8S_NAMESPACE}

                cp k8s/k6-job.yaml /tmp/k6-job.yaml

                sed -i "s|K6_SCENARIO_PLACEHOLDER|${K6_SELECTED}|g" /tmp/k6-job.yaml
                kubectl apply -f /tmp/k6-job.yaml

                echo "Waiting for K6 job to finish..."

                for i in $(seq 1 270)
                do
                    COMPLETE_STATUS=$(kubectl get job k6-load-test -n ${K8S_NAMESPACE} -o jsonpath='{.status.conditions[?(@.type=="Complete")].status}' || true)
                    FAILED_STATUS=$(kubectl get job k6-load-test -n ${K8S_NAMESPACE} -o jsonpath='{.status.conditions[?(@.type=="Failed")].status}' || true)

                    if [ "$COMPLETE_STATUS" = "True" ]; then
                        echo "K6 job completed successfully."
                        break
                    fi

                    if [ "$FAILED_STATUS" = "True" ]; then
                        echo "K6 job failed."
                        kubectl logs job/k6-load-test -n ${K8S_NAMESPACE} || true
                        exit 1
                    fi

                    echo "K6 job still running... attempt $i"
                    sleep 10
                done

                COMPLETE_STATUS=$(kubectl get job k6-load-test -n ${K8S_NAMESPACE} -o jsonpath='{.status.conditions[?(@.type=="Complete")].status}' || true)

                if [ "$COMPLETE_STATUS" != "True" ]; then
                    echo "K6 job did not complete before timeout."
                    kubectl logs job/k6-load-test -n ${K8S_NAMESPACE} || true
                    exit 1
                fi

                mkdir -p k6-results

                kubectl logs job/k6-load-test -n ${K8S_NAMESPACE} | tee k6-results/k6-${K6_SELECTED}-report.txt

                echo "K6 test completed successfully."
            '''
        }
    }
}
    }

    post {
        success {
            echo "CI/CD pipeline completed successfully."
            echo "Backend image: ${DOCKERHUB_USER}/${BACKEND_IMAGE}:${IMAGE_TAG}"
            echo "Front image: ${DOCKERHUB_USER}/${FRONT_IMAGE}:${IMAGE_TAG}"
            echo "Admin image: ${DOCKERHUB_USER}/${ADMIN_IMAGE}:${IMAGE_TAG}"
            echo "Frontend URL: http://${WORKER_IP}:${FRONTEND_NODEPORT}"
            echo "Admin URL: http://${WORKER_IP}:${ADMIN_NODEPORT}"
            echo "Backend URL: http://${WORKER_IP}:${BACKEND_NODEPORT}/backend"
            echo "SonarQube URL: http://192.168.1.24:9000/dashboard?id=beforeitgoes"
            echo "K6 report archived in Jenkins artifacts."
        }

        failure {
            echo "Pipeline failed. Check the console output."
        }

        always {
            archiveArtifacts artifacts: 'repo/backend/target/*.jar, repo/frontend/dist/**, repo/k6-results/**', allowEmptyArchive: true
        }
    }
}