pipeline {
  agent any

  options {
    timestamps()
    buildDiscarder(logRotator(numToKeepStr: '10'))
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Environment Check') {
      steps {
        sh 'java -version'
        sh 'mvn -version'
        sh 'node -v'
        sh 'npm -v'
        sh 'docker --version'
        sh 'docker compose version'
        sh 'kubectl version --client'
        sh 'kubectl get nodes'
      }
    }

    stage('Build Backend') {
      steps {
        dir('backend') {
          sh 'mvn clean package -DskipTests'
        }
      }
    }

    stage('Install Frontend Dependencies') {
      steps {
        dir('frontend') {
          sh 'npm ci --legacy-peer-deps'
        }
      }
    }

    stage('Build Frontend Front') {
      steps {
        dir('frontend') {
          sh 'npx ng build front --configuration production'
        }
      }
    }

    stage('Build Frontend Admin') {
      steps {
        dir('frontend') {
          sh 'npx ng build admin --configuration production --base-href=/admin/'
        }
      }
    }
  }

  post {
    success {
      echo 'Initial CI validation completed successfully.'
    }
    failure {
      echo 'Initial CI validation failed. Check the Jenkins console output.'
    }
    always {
      archiveArtifacts artifacts: 'backend/target/*.jar, frontend/dist/**', fingerprint: true, allowEmptyArchive: true
    }
  }
}
